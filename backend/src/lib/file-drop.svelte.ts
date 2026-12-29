import type { OptionsInput } from '#lib/utils/options.js';
import type { Attachment } from 'svelte/attachments';
import { elementContainsEventTarget } from './utils/dom';
import { isTruthy } from './utils/array';
import { on } from 'svelte/events';
import { OptionsModel } from './utils/models.ts';

type FileDropOptions = {
  /** Takes the files dropped, those of the types in `accept`. */
  onDrop?: (files: File[]) => void;
  /** The content types it takes. Without them, it takes no files. */
  accept?: string[];
  /** Whether it takes several files at once. @default false */
  multiple?: boolean;
  /** Whether it takes files. @default true */
  isEnabled?: boolean;
};

/** What an element takes files dropped on it with, by `fileDrop`, and whether some are over it. */
class FileDropModel extends OptionsModel<FileDropOptions> {
  readonly onDrop = $derived(this.opts.onDrop);
  readonly accept = $derived(this.opts.accept);
  readonly multiple = $derived(this.opts.multiple ?? false);
  readonly isEnabled = $derived.by(() => {
    const { isEnabled = true } = this.opts;
    return isEnabled && !!this.accept && !!this.onDrop;
  });

  /** Whether files are dragged over the element, as `fileDrop` sets it. */
  isOver = $state(false);
}

export const createFileDropModel = (opts: OptionsInput<FileDropOptions>) => {
  return new FileDropModel(opts);
};

/** Takes the files dropped on an element, as `model` says: `{@attach fileDrop(model)}`. */
export const fileDrop = (model: FileDropModel): Attachment<HTMLElement> => {
  const fileItemsFromEvent = (e: DragEvent) => {
    const items = e.dataTransfer?.items ?? [];
    const all = [...items].filter((item) => item.kind === 'file') ?? [];
    const accepted = all.filter((item) => {
      return model.accept?.includes(item.type);
    });
    let isValid;
    if (model.multiple) {
      isValid = accepted.length > 0;
    } else {
      isValid = all.length === 1 && accepted.length === 1;
    }
    return { all, accepted, isValid };
  };

  return (element) => {
    const onWindowDragOver = (e: DragEvent) => {
      if (!model.isEnabled) {
        return;
      }
      const { all, isValid } = fileItemsFromEvent(e);
      if (all.length) {
        e.preventDefault();
        if (e.dataTransfer) {
          if (elementContainsEventTarget(element, e)) {
            e.dataTransfer.dropEffect = isValid ? 'copy' : 'none';
            model.isOver = true;
          } else {
            e.dataTransfer.dropEffect = 'none';
            model.isOver = false;
          }
        }
      }
    };

    const onDrop = (e: DragEvent) => {
      if (!model.isEnabled) {
        return;
      }
      const { all, accepted, isValid } = fileItemsFromEvent(e);
      if (all.length > 0) {
        e.preventDefault();
        if (isValid) {
          const files = accepted.map((item) => item.getAsFile()).filter(isTruthy);
          model.onDrop?.(files);
        }
      }
      model.isOver = false;
    };

    const cancel = [on(element, 'drop', onDrop), on(window, 'dragover', onWindowDragOver)];

    return () => {
      cancel.forEach((c) => c());
    };
  };
};
