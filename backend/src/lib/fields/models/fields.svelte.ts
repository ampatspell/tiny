import { OptionsModel } from '#lib/utils/models.js';
import { getter, type OptionsInput } from '#lib/utils/options.js';
import { run } from '#lib/utils/utils.js';
import { FieldsError, messageFor, reportUnexpected, type Rejection, type ToRejections } from './errors.ts';
import type { Factory } from './factory.svelte.ts';
import { FieldDefinition } from './field-definition.svelte.ts';
import { Field, fieldsIn } from './field.svelte.ts';
import { rejectablesIn } from './rejectable.svelte.ts';
import type { Data, InferFields, InferSerializedAll, InferSerializedDirty } from './types.svelte.ts';

/** What fields serialize to, `R` being their definitions: `all` of their values, or those that are `dirty`. */
class Serialized<R extends Data = Data> {
  private readonly fields: { record: InferFields<R> };
  private readonly record = $derived.by(() => this.fields.record);

  constructor(fields: { record: InferFields<R> }) {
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
    }) as InferSerializedAll<R>;
  });

  readonly dirty = $derived.by(() => {
    const serialized = this.withFields((arg) => {
      if (arg instanceof Field) {
        return arg.serialized.dirty;
      } else {
        return arg;
      }
    }) as InferSerializedDirty<R>;
    if (Object.keys(serialized).length) {
      return serialized;
    }
  });
}

const createSerialized = <R extends Data>(fields: { record: InferFields<R> }) => {
  return new Serialized(fields);
};

export type FieldsOptions<D extends Data, R extends Data> = {
  data: D;
  factory: Factory<D, R>;
};

/** The fields that edit `data`, `D`, `R` being their definitions, as `define` is given them. */
export class Fields<D extends Data = Data, R extends Data = Data> extends OptionsModel<FieldsOptions<D, R>> {
  /** What they edit, as it was given: without the edits. */
  readonly data = $derived.by(() => this.opts.data);
  /** Whether they're touched, shared with the fields of their arrays' items. */
  readonly context = $derived.by(() => this.opts.factory.context);
  private readonly definition = $derived.by(() => this.opts.factory.record);

  /** The fields, each by its key: `fields.record.title`. */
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
    return record as InferFields<R>;
  });

  /** The values to save: `all` of them, or those that are `dirty`, `undefined` if none is. */
  readonly serialized = createSerialized<R>(this);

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

  /** Whether any of them was changed. */
  readonly isDirty = $derived(!!this.all.find((field) => field.isDirty));
  /** Whether all of them are valid, an array's deleted items aside. */
  readonly isValid = $derived(Object.values(this.fieldsRecord).every((field) => field.isValid));
  /** Whether any of them shows an error, an array's deleted items aside. */
  readonly hasError = $derived(Object.values(this.fieldsRecord).some((field) => field.hasError));
  /** Whether their errors are shown: once `touch` was called, as saving does. */
  readonly isTouched = $derived(this.context.isTouched);

  /** Has the fields show their errors, and returns whether they're all valid. */
  readonly touch = () => {
    this.context.touch();
    if (!this.isValid) {
      this.context.failed(this);
    }
    return this.isValid;
  };

  /** Has the fields hide their errors again. */
  readonly untouch = () => {
    this.context.untouch();
  };

  /** Discards the edits. */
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
    this.context.failed(this);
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
      reportUnexpected('Submitting a form failed', error);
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

  /** Whether `field` is one of them, or in one of their arrays' items. */
  containsField(field: Field) {
    return this.all.includes(field);
  }
}

export const createFieldsFromFactory = <D extends Data, R extends Data>(opts: OptionsInput<FieldsOptions<D, R>>) => {
  return new Fields(opts);
};
