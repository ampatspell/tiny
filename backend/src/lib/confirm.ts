import { confirmation } from './floating/layout/confirmation.svelte';
import { useFloaters } from './floating/floaters/model.svelte.ts';
import { basic, center } from './floating/position.ts';

/** What a confirmation says, and where it opens. */
export type ConfirmOptions = {
  /** What it asks, such as `Delete?`. */
  title: string;
  /** More about it, under the title. */
  description?: string;
  /** The label of the button that confirms, such as `Delete`. */
  confirm: string;
  /** The cancel button's label, or `false` for none, as for a message. @default 'Cancel' */
  cancel?: string | false;
  /** What it opens beside, such as the button that was pressed. Without it, it opens in the middle of the window. */
  reference?: HTMLElement;
};

/**
 * A function that asks to confirm something, in a popup, and resolves to whether it was: `false` if it was cancelled, or
 * closed. In the admin, or on a page in `tiny.svelte`. Call `useConfirm` as a component is made, and what it returns
 * whenever it's needed:
 *
 *   const confirm = useConfirm();
 *
 *   const onClick = async (reference: HTMLElement) => {
 *     if (await confirm({ reference, title: 'Delete?', confirm: 'Delete' })) {
 *       await deletePost({ id });
 *     }
 *   };
 */
export const useConfirm = () => {
  const floaters = useFloaters();
  return async (options: ConfirmOptions) => {
    const { reference } = options;
    const floater = floaters.open({
      snippet: confirmation,
      request: options,
      reference: reference ?? document.body,
      position: reference ? basic() : center(),
      close: false,
    });
    return await floater.response;
  };
};
