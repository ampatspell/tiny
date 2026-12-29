import type { OptionsInput } from '#lib/utils/options.js';
import type { InputAutocomplete, InputRows } from '#lib/input.svelte';
import { formatMarkdown } from '#lib/markdown/format.js';
import type { FieldOptions } from '../models/field.svelte.ts';
import type { CreateFieldOptions } from '../models/field-definition.svelte.ts';
import String from './-string.svelte';
import { ValueField, ValueFieldDefinition, type ValueFieldDefinitionOptions } from './value.svelte.ts';

type T = string;

/** How a string field's text is written: `plain`, as it is, or `markdown`, which its editor previews and formats. */
type StringFormat = 'plain' | 'markdown';

export class StringField extends ValueField<T, T, StringFieldDefinition> {
  readonly type = $derived(this.definition.type);
  readonly format = $derived(this.definition.format);
  readonly variant = $derived(this.definition.variant);
  readonly rows = $derived(this.definition.rows);
  /** `fill` if its textarea takes up the height that the form has left, `regular` if only its own. */
  readonly height: 'regular' | 'fill' = $derived(this.rows === 'fill' ? 'fill' : 'regular');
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

const createStringField = (opts: OptionsInput<FieldOptions<StringFieldDefinition>>) => {
  return new StringField(opts);
};

export type StringFieldDefinitionOptions = ValueFieldDefinitionOptions<T, StringField> & {
  autocomplete?: InputAutocomplete;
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
  ) &
  (
    | {
        type: 'textarea';
        /**
         * How many lines tall it is, or `fill` for all the height that its form has left, 6 lines at least: the form is
         * to fill the page too, `<Form size="fill">`. @default 6
         */
        rows?: InputRows;
      }
    | {
        type?: 'text' | 'password';
        rows?: never;
      }
  );

export class StringFieldDefinition extends ValueFieldDefinition<T, StringFieldDefinitionOptions> {
  readonly type = $derived(this.opts.type);
  readonly format = $derived.by<StringFormat>(() => {
    const { type, format = 'plain' } = this.opts;
    if (type === 'password') {
      return 'plain';
    }
    return format;
  });
  readonly variant = $derived(this.opts.variant);
  readonly rows = $derived(this.opts.rows);
  readonly autofocus = $derived(this.opts.autofocus ?? false);
  readonly autocomplete = $derived(this.opts.autocomplete);

  field(opts: CreateFieldOptions): StringField {
    return createStringField({
      definition: this,
      ...opts,
    });
  }
}

export const createStringFieldDefinition = (opts: OptionsInput<StringFieldDefinitionOptions>) => {
  return new StringFieldDefinition(opts);
};
