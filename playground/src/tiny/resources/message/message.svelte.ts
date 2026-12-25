import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import type { ResourceEditorData } from '@ampatspell/tiny/resources/define';
import { files } from '@ampatspell/tiny/files.svelte';
import { images, run } from '@ampatspell/tiny/utils/utils';
import Page from './page.svelte';
import { saveMessage, type Message } from './message.remote';
import { useAction } from '@ampatspell/tiny/utils/action.svelte';
import { resolve } from '$app/paths';
import { useEvents } from '@ampatspell/tiny/events/events.svelte';

const transform = (data: ResourceEditorData<Message>) => {
  return {
    ...data,
    background: files.asUniversal(data.background),
  };
};

type MessageValues = ReturnType<typeof transform>;

const upload = async (file: globalThis.File | undefined) => {
  if (!file) {
    return null;
  }
  const stored = await files.upload(file);
  return stored.id;
};

export class MessageEdit extends ResourceEditor<Message, MessageValues> {
  protected readonly transform = transform;
  readonly component = Page;
  readonly title = $derived(this.resource.label);

  readonly fields = this.define(({ string, color, file }) => ({
    label: string('label', {
      format: 'markdown',
      variant: 'message',
      didUpdate: ({ after }) => {
        // Only to show the change live in the frontend, before it's saved
        useEvents().emit('did-update-field', { key: 'message:label', value: after });
      },
    }),
    textColor: color('textColor', {
      didUpdate: ({ after }) => {
        // Only to show the change live in the frontend, before it's saved
        useEvents().emit('did-update-field', { key: 'message:text-color', value: after });
      },
    }),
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
