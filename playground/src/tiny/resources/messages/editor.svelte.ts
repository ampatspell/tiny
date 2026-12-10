import { ResourceEditor } from '@ampatspell/tiny-backend/resources/editor.svelte';
import type { ResourceEditorData } from '@ampatspell/tiny-backend/resources/define';
import { files } from '@ampatspell/tiny-backend/files.svelte';
import { images, run } from '@ampatspell/tiny-backend/utils/utils';
import Page from './page.svelte';
import { saveMessage, type Messages } from './messages.remote';
import { useAction } from '@ampatspell/tiny-backend/utils/action.svelte';
import { resolve } from '$app/paths';

const transform = (data: ResourceEditorData<Messages>) => {
  return {
    ...data,
    background: files.asUniversal(data.background),
  };
};

type MessagesValues = ReturnType<typeof transform>;

const upload = async (file: globalThis.File | undefined) => {
  if (!file) {
    return null;
  }
  const stored = await files.upload(file);
  return stored.id;
};

export class MessagesEdit extends ResourceEditor<Messages, MessagesValues> {
  protected readonly transform = transform;
  readonly component = Page;
  readonly title = $derived(this.resource.label);

  readonly fields = this.define(({ string, file }) => ({
    label: string('label'),
    background: file('background', {
      accept: images,
      variant: '400x400',
    }),
  }));

  protected readonly create = undefined;

  protected readonly save = async () => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      const { background, ...rest } = dirty;
      if (background) {
        await saveMessage({ ...rest, backgroundId: await upload(background.file) });
      } else {
        await saveMessage(rest);
      }
    }
  };

  protected readonly destroy = undefined;

  readonly frontend = run(() => {
    return useAction({
      action: resolve('/'),
    });
  });
}
