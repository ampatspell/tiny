import { OptionsModel } from './models.js';
import { getter, type OptionsInput } from './options.js';

/** What an `Action` is made from. Each can be a `getter()`, to follow what it reads. */
export type ActionOptions<T> = {
  /** Whether its button is shown, but can't be pressed. */
  isDisabled?: boolean;
  /** Whether its button isn't shown. */
  isHidden?: boolean;
  /** What its button does: a function, or for a link, the path it goes to. */
  action: T;
};

/** What a button does, and whether it's disabled or hidden. */
export class Action<T> extends OptionsModel<ActionOptions<T>> {
  readonly isDisabled = $derived(this.opts.isDisabled ?? false);
  readonly isHidden = $derived(this.opts.isHidden ?? false);
  readonly action = $derived(this.opts.action);
}

/** An action that is never disabled or hidden, such as a link to a page: `asAction(resolve('/daily'))`. */
export const asAction = <T>(action: T) => {
  return new Action<T>({ action });
};

/** An action, with whether it's disabled or hidden: `createAction({ isDisabled: getter(() => …), action })`. */
export const createAction = <T>(opts: OptionsInput<ActionOptions<T>>) => {
  return new Action<T>(opts);
};

type Blank = 'hides' | 'disables';
/** @internal */
export const fromOptional = <T>(
  parent: Action<T | undefined> | undefined,
  parentBlank?: Blank,
  actionBlank?: Blank,
) => {
  const noParent = !parent;
  const noAction = !parent?.action;
  const isDisabled = getter(() => {
    if (noParent && parentBlank === 'disables') {
      return true;
    } else if (noAction && actionBlank === 'disables') {
      return true;
    }
    return parent?.isDisabled ?? false;
  });
  const isHidden = getter(() => {
    if (noParent && parentBlank === 'hides') {
      return true;
    } else if (noAction && actionBlank === 'hides') {
      return true;
    }
    return parent?.isHidden ?? false;
  });
  return new Action<T | undefined>({
    action: getter(() => parent?.action),
    isDisabled,
    isHidden,
  });
};

/** @internal */
export const asEnabled = <T>(action?: Action<T>) => {
  if (action && !action.isDisabled && !action.isHidden) {
    return action;
  }
};
