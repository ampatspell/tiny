import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import { ResourceList } from '@ampatspell/tiny/resources/list.svelte';
import type { ResourceEditorData } from '@ampatspell/tiny/resources/define';
import type { KnownErrors } from '@ampatspell/tiny/fields/models/errors';
import { files } from '@ampatspell/tiny/files.svelte';
import { notBlank } from '@ampatspell/tiny/fields/models/validator.svelte';
import { images } from '@ampatspell/tiny/utils/utils';
import { createClock } from '@ampatspell/tiny/utils/time';
import { asAction, createAction } from '@ampatspell/tiny/utils/action.svelte';
import { resolve } from '$app/paths';
import { getter } from '@ampatspell/tiny/utils/options.svelte';
import __Item__Page from './page.svelte';
import __Item__ListItem from './item.svelte';
import { create__Item__, delete__Item__, save__Item__, type __Item__, type __Item__Summary } from './__name__.remote';

/** How many days back, today included, a new one may be for. */
const DAYS = 7;

/** The __name__'s first day: none is added for a day before it. */
const START = '2026-09-12';

/** Whose today a new one's days count back from. */
const TIME_ZONE = 'Europe/Riga';

const transform = (data: ResourceEditorData<__Item__>) => {
  return {
    ...data,
    file: files.asUniversal(data.file),
  };
};

type __Item__Values = ReturnType<typeof transform>;

const subscribeToClock = createClock();

/** Today in Riga (YYYY-MM-DD), checked each second while it's read, so that it turns at midnight. */
const getToday = () => {
  subscribeToClock();
  return Temporal.Now.plainDateISO(TIME_ZONE).toJSON();
};

/** The oldest of the last 7 days up to `today` that isn't in `dates`, none before `START`. */
const oldestMissing = (dates: string[], today: string) => {
  const day = Temporal.PlainDate.from(today);
  let oldest: string | undefined;
  for (let days = 0; days < DAYS; days++) {
    const date = day.subtract({ days }).toJSON();
    if (!dates.includes(date)) {
      oldest = date;
    }
    if (date === START) {
      break;
    }
  }
  return oldest;
};

/**
 * The __name__ in the sidebar, each by its number, caption and date, and the public page. "Add new" adds one
 * at once, for the oldest of the last 7 days that has none, and is disabled while none is missing.
 */
export class __Name__List extends ResourceList<__Item__Summary, __Item__> {
  readonly component = __Item__ListItem;
  readonly frontend = asAction(resolve('/__name__'));

  /** The oldest of the last 7 days that has none, if any. */
  private readonly missing = $derived.by(() => {
    const dates = this.items.map((item) => item.date);
    return oldestMissing(dates, getToday());
  });

  private readonly addMissing = async () => {
    const date = this.missing;
    if (date) {
      return await create__Item__({ date });
    }
  };

  readonly add = createAction({
    isDisabled: getter(() => this.missing === undefined),
    action: this.addMissing,
  });
}

const upload = async (file: globalThis.File | undefined) => {
  if (!file) {
    return null;
  }
  const stored = await files.upload(file);
  return stored.id;
};

export class __Item__Edit extends ResourceEditor<__Item__, __Item__Values> {
  protected readonly transform = transform;
  readonly component = __Item__Page;
  readonly title = $derived(`#${this.data.number}`);

  readonly fields = this.define(({ string, number, date, file }) => ({
    caption: string('caption'),
    date: date('date', {
      validator: notBlank,
    }),
    number: number('number'),
    file: file('file', {
      accept: images,
      variant: '400x400',
    }),
  }));

  /** Which field an error that `save` fails with is about, such as `{ field: 'date' }`. None yet. */
  protected readonly knownErrors: KnownErrors<__Item__Edit> = () => undefined;

  // Added at once by its list's `add`, not edited in the "Add new" floater first
  protected readonly create = undefined;

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      const { file, ...rest } = dirty;
      if (file) {
        const fileId = await upload(file.file);
        await this.withKnownErrors(() => save__Item__({ ...rest, id, fileId }));
      } else {
        await this.withKnownErrors(() => save__Item__({ ...rest, id }));
      }
    }
  };

  protected readonly destroy = async (id: string) => {
    await delete__Item__({ id });
  };
}
