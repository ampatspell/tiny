import { createContext } from 'svelte';
import { Model, type OptionsInput } from './utils/options.svelte.ts';

/** What `setLabel` takes. */
export type LabelOptions = {
  /** The text, `undefined` for none. */
  label: string | undefined;
};

/** The text that names the controls inside it, such as a tooltip's. */
export class Label extends Model<LabelOptions> {
  /** The text, `undefined` if there's none. */
  readonly label = $derived.by(() => this.opts.label);
}

const [get, set, has] = createContext<Label>();

/** Sets the label for the controls inside: those that show no text and have no label of their own are named by it. */
export const setLabel = (opts: OptionsInput<LabelOptions>) => {
  return set(new Label(opts));
};

/** The label of what the control is in, such as a tooltip: its `label` is `undefined` outside of one. */
export const useLabel = () => {
  if (has()) {
    return get();
  }
  return new Label({ label: undefined });
};
