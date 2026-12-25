import type { InputAutocomplete } from '#lib/input.svelte';
import { formatMarkdown } from '#lib/markdown/format.js';
import type { CreateFieldOptions } from '../models/field-definition.svelte.ts';
import String from './-string.svelte';
import { ValueField, ValueFieldDefinition, type ValueFieldDefinitionOptions } from './value.svelte.ts';

type T = string;

/** How a string field's text is written: `plain`, as it is, or `markdown`, which its editor previews and formats. */
export type StringFormat = 'plain' | 'markdown';

export class StringField extends ValueField<T, T, StringFieldDefinition> {
  readonly type = $derived(this.definition.type);
  readonly format = $derived(this.definition.format);
  readonly variant = $derived(this.definition.variant);
  readonly rows = $derived(this.definition.rows);
  readonly autofocus = $derived(this.definition.autofocus);
  readonly autocomplete = $derived(this.definition.autocomplete);
  readonly onInput = (next: string) => this.update(next);

  /** Whether a markdown field's editor shows its text rendered, in place of the textarea. */
  isPreviewing = $state(false);

  /** Whether `formatValue` is formatting the text. */
  isFormatting = $state(false);

  /** Switches a markdown field's editor between its textarea and the text rendered. */
  readonly togglePreview = () => {
    this.isPreviewing = !this.isPreviewing;
  };

  /** Formats a markdown field's text with Prettier, as `formatMarkdown` does. */
  readonly formatValue = async () => {
    this.isFormatting = true;
    try {
      this.update(await formatMarkdown(this.value ?? ''));
    } finally {
      this.isFormatting = false;
    }
  };

  protected readonly _serialized = $derived(this.value);
  protected editor = String;
}

export type StringFieldDefinitionOptions = ValueFieldDefinitionOptions<T, StringField> & {
  autocomplete?: InputAutocomplete;
  rows?: number;
  autofocus?: boolean;
} & (
    | {
        /** The input: a line of `text` (the default), or a `textarea`, for text of more than one line. */
        type?: 'text' | 'textarea';
        /** How its text is written: `plain`, the default, or `markdown`. */
        format?: StringFormat;
        /** The markdown variant whose components its Preview has, of `src/tiny/markdown.ts`. @default `default` */
        variant?: Tiny.MarkdownVariant;
      }
    | {
        /** A `password`, which takes no `format` or `variant`. */
        type: 'password';
        format?: never;
        variant?: never;
      }
  );

export class StringFieldDefinition extends ValueFieldDefinition<T, StringField, StringFieldDefinitionOptions> {
  readonly type = $derived(this.opts.type);
  readonly format = $derived(this.opts.type === 'password' ? 'plain' : (this.opts.format ?? 'plain'));
  readonly variant = $derived(this.opts.variant);
  readonly rows = $derived(this.opts.rows ?? 6);
  readonly autofocus = $derived(this.opts.autofocus ?? false);
  readonly autocomplete = $derived(this.opts.autocomplete);

  field(opts: CreateFieldOptions): StringField {
    return new StringField({
      definition: this,
      ...opts,
    });
  }
}
