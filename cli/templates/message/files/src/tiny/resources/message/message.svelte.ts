import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import type { ResourceEditorData } from '@ampatspell/tiny/resources/define';
import type { KnownErrors } from '@ampatspell/tiny/fields/models/errors';
import { files } from '@ampatspell/tiny/files.svelte';
import { images, run } from '@ampatspell/tiny/utils/utils';
import Page from './page.svelte';
import { saveMessage, type Message } from './message.remote';
import { createAction } from '@ampatspell/tiny/utils/action.svelte';
import { resolve } from '$app/paths';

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
    label: string('label'),
    textColor: color('textColor'),
    background: file('background', {
      accept: images,
      variant: '400x400',
    }),
  }));

  /** Which field an error that `save` fails with is about, such as `{ field: 'label' }`. None yet. */
  protected readonly knownErrors: KnownErrors<MessageEdit> = () => undefined;

  protected readonly create = undefined;

  protected readonly save = async () => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      const { background, ...rest } = dirty;
      if (background) {
        const backgroundId = await upload(background.file);
        await this.withKnownErrors(() => saveMessage({ ...rest, backgroundId }));
      } else {
        await this.withKnownErrors(() => saveMessage(rest));
      }
    }
  };

  protected readonly destroy = undefined;

  readonly frontend = run(() => {
    return createAction({
      action: resolve('/'),
    });
  });
}
