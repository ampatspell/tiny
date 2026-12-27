import { OptionsModel } from '#lib/utils/models.js';
import { type OptionsInput } from '#lib/utils/options.js';
import { sentenceCase } from 'text-sentence-case';
import type { FieldsContext } from './context.svelte.ts';
import type { Field } from './field.svelte.ts';
import type { Data } from './types.svelte.ts';

type BaseFieldDefinitionOptions = {
  label?: string;
  description?: string;
};

export type FieldDefinitionOptions = {
  context: FieldsContext;
  key: string;
} & BaseFieldDefinitionOptions;

export type CreateFieldOptions = OptionsInput<{ data: Data }>;

export abstract class FieldDefinition<
  O extends FieldDefinitionOptions = FieldDefinitionOptions,
> extends OptionsModel<O> {
  protected readonly meta = this.defineMeta({ serialized: ['key'] });

  readonly context = $derived.by(() => this.opts.context);
  readonly key = $derived.by(() => this.opts.key);
  readonly label = $derived.by(() => this.opts.label ?? sentenceCase(this.key));
  readonly description = $derived.by(() => this.opts.description);

  abstract field(opts: CreateFieldOptions): Field;
}
