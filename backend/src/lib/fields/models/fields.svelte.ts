import { isHttpError } from '@sveltejs/kit';
import { report } from '#lib/_report.js';
import { getter, options, type OptionsInput } from '#lib/utils/options.svelte.js';
import { run } from '#lib/utils/utils.js';
import { FieldsError, messageFor, type Rejection, type ToRejections } from './errors.ts';
import type { Factory } from './factory.svelte.ts';
import { FieldDefinition } from './field-definition.svelte.ts';
import { Field, fieldsIn } from './field.svelte.ts';
import { rejectablesIn } from './rejectable.svelte.ts';
import type {
  Data,
  InferFieldsDefinitionRecordFromFactory,
  InferFieldsRecordFromDefinitionRecord,
  InferSerializedAllFromFieldsRecord,
  InferSerializedDirtyFromFieldsRecord,
} from './types.svelte.ts';

export class Serialized<
  D extends Data = Data,
  F extends Factory<D, InferFieldsDefinitionRecordFromFactory<F>> = Factory<D>,
> {
  private readonly fields: Fields<D, F>;
  private readonly record = $derived.by(() => this.fields.record);

  constructor(fields: Fields<D, F>) {
    this.fields = fields;
  }

  private withFields(cb: (arg: unknown) => unknown) {
    const record = this.record;
    const serialized: Record<string, unknown> = {};
    for (const key in record) {
      const field = record[key];
      const result = cb(field);
      if (result !== undefined) {
        serialized[key] = result;
      }
    }
    return serialized;
  }

  readonly all = $derived.by(() => {
    return this.withFields((arg) => {
      if (arg instanceof Field) {
        return arg.serialized.all;
      } else {
        return arg;
      }
    }) as InferSerializedAllFromFieldsRecord<typeof this.record>;
  });

  readonly dirty = $derived.by(() => {
    const serialized = this.withFields((arg) => {
      if (arg instanceof Field) {
        return arg.serialized.dirty;
      } else {
        return arg;
      }
    }) as Partial<InferSerializedDirtyFromFieldsRecord<typeof this.record>>;
    if (Object.keys(serialized).length) {
      return serialized;
    }
  });
}

export type FieldsOptions<D extends Data, F extends Factory<D>> = {
  data: D;
  factory: F;
};

export class Fields<
  D extends Data = Data,
  F extends Factory<D, InferFieldsDefinitionRecordFromFactory<F>> = Factory<D>,
> {
  private readonly opts: FieldsOptions<D, F>;

  constructor(opts: OptionsInput<FieldsOptions<D, F>>) {
    this.opts = options(opts);
  }

  readonly data = $derived.by(() => this.opts.data);
  readonly context = $derived.by(() => this.opts.factory.context);
  private readonly definition = $derived.by(() => this.opts.factory.record);

  readonly record = $derived.by(() => {
    const { definition } = this;
    const data = getter(() => this.data);
    const record: Record<string, unknown> = {};
    for (const key in definition) {
      const value = definition[key];
      if (value instanceof FieldDefinition) {
        record[key] = value.field({ data });
      } else {
        record[key] = value;
      }
    }
    return record as InferFieldsRecordFromDefinitionRecord<typeof definition>;
  });

  readonly serialized = new Serialized(this);

  /** The `record`'s fields, without what isn't one, such as a field left out as `undefined`. */
  private readonly fieldsRecord = $derived.by(() => {
    const { record } = this;
    const fields: Record<string, Field> = {};
    for (const key in record) {
      const field = record[key];
      if (field instanceof Field) {
        fields[key] = field;
      }
    }
    return fields;
  });

  private readonly all = $derived(fieldsIn(Object.values(this.fieldsRecord)));

  /** What a save can be rejected for: its fields, and its arrays' items. */
  readonly rejectables = $derived(rejectablesIn(Object.values(this.fieldsRecord)));

  readonly isDirty = $derived(!!this.all.find((field) => field.isDirty));
  readonly isValid = $derived(!this.all.find((field) => !field.isValid));
  readonly isTouched = $derived(this.context.isTouched);

  readonly touch = () => {
    this.context.touch();
    return this.isValid;
  };

  readonly untouch = () => {
    this.context.untouch();
  };

  readonly rollback = () => {
    this.all.forEach((field) => field.rollback());
    this.untouch();
    this.clearRejections();
  };

  private _rejection = $state<string>();

  /** Why the last `attempt` failed, if it isn't about a field: what to show for the whole form. */
  readonly rejection = $derived(this._rejection);

  /** Clears the form's `rejection` and its fields', as `attempt` does once it's done. */
  readonly clearRejections = () => {
    this._rejection = undefined;
    this.rejectables.forEach((rejectable) => rejectable.reject(undefined));
  };

  /** The form's own field or array's item that `rejection` is about, if it has it. */
  private readonly resolve = (rejection: Rejection) => {
    const about = run(() => {
      if ('item' in rejection) {
        return rejection.item;
      }
      if ('field' in rejection) {
        const { field } = rejection;
        return typeof field === 'string' ? this.fieldsRecord[field] : field;
      }
    });
    return this.rejectables.find((rejectable) => rejectable === about);
  };

  /** Shows what `error` says on the fields and items it's about, and the rest as the form's. */
  private readonly reject = (error: FieldsError) => {
    const messages: string[] = [];
    for (const rejection of error.rejections) {
      const message = rejection.message ?? messageFor(error.cause);
      const rejectable = this.resolve(rejection);
      if (rejectable) {
        rejectable.reject(message);
      } else if (!messages.includes(message)) {
        messages.push(message);
      }
    }
    if (messages.length) {
      this._rejection = messages.join(', ');
    }
  };

  /** Runs `cb` with the fields holding on to which changes they had as it started. */
  private readonly withHold = async <T>(cb: () => Promise<T>) => {
    const releases = this.all.map((field) => field['hold']());
    try {
      return await cb();
    } finally {
      releases.forEach((release) => release());
    }
  };

  /**
   * Runs `cb`, such as a save, and shows why it failed if it throws, as the form's `rejection` and its fields'. The last
   * ones stay until it's done, so that the same one again doesn't go and come back. It doesn't reject, but resolves to
   * `undefined`: what has to wait for `cb` to work goes inside it. An error that isn't an `error()`, such as being
   * offline or a bug, is reported too:
   *
   *   const id = await fields.attempt(async () => {
   *     return await createUser(fields.serialized.all);
   *   });
   */
  readonly attempt = async <T>(cb: () => Promise<T>) => {
    try {
      const result = await this.withHold(cb);
      this.clearRejections();
      return result;
    } catch (error) {
      this.clearRejections();
      if (error instanceof FieldsError) {
        this.reject(error);
        return;
      }
      this._rejection = messageFor(error);
      // An `error()` is on purpose, and the server has reported one it didn't expect
      if (!isHttpError(error)) {
        report({ message: 'Submitting a form failed', error });
      }
    }
  };

  /**
   * Calls `run`, and turns what it throws into what `onError` says of the fields, for the `attempt` around it to show.
   * It still rejects, so what comes after it doesn't run. What `onError` returns nothing for stays as it is:
   *
   *   await fields.withErrors(
   *     () => saveUser({ id, email }),
   *     (error) => {
   *       if (isErrorCode(error, ErrorCode.emailTaken)) {
   *         return { field: 'email' };
   *       }
   *     },
   *   );
   */
  // A method: as a property, fields with other keys wouldn't be assignable to `Fields`
  async withErrors<T>(run: () => Promise<T>, onError: ToRejections<keyof this['record'] & string>) {
    try {
      return await run();
    } catch (error) {
      const rejections = [onError(error) ?? []].flat();
      if (rejections.length) {
        throw new FieldsError(rejections, error);
      }
      throw error;
    }
  }

  containsField(field: Field) {
    return this.all.includes(field);
  }
}
