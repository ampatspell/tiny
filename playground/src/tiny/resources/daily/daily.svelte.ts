import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import type { ResourceEditorData } from '@ampatspell/tiny/resources/define';
import { files } from '@ampatspell/tiny/files.svelte';
import { notBlank } from '@ampatspell/tiny/fields/models/validator.svelte';
import { images } from '@ampatspell/tiny/utils/utils';
import { createClock } from '@ampatspell/tiny/utils/time';
import { useAction } from '@ampatspell/tiny/utils/action.svelte';
import { getter } from '@ampatspell/tiny/utils/options.svelte';
import Page from './page.svelte';
import { createDailyItem, deleteDailyItem, getDaily, saveDailyItem, type DailyItem } from './daily.remote';

/** How many days back, today included, a new daily item may be for. */
const DAYS = 7;

/** The daily's first day: no daily item is added for a day before it. */
const START = '2026-09-12';

/** Whose today a new daily item's days count back from. */
const TIME_ZONE = 'Europe/Riga';

const transform = (data: ResourceEditorData<DailyItem>) => {
  return {
    ...data,
    file: files.asUniversal(data.file),
  };
};

type DailyItemValues = ReturnType<typeof transform>;

const subscribeToClock = createClock();

/** Today in Riga (YYYY-MM-DD), checked each second while it's read, so that it turns at midnight. */
const getToday = () => {
  subscribeToClock();
  return Temporal.Now.plainDateISO(TIME_ZONE).toJSON();
};

/** The oldest of the last 7 days up to `today` with no daily item in `dates`, none before `START`. */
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

/** The editor's `add`: a daily item for the oldest of the last 7 days that has none, disabled while none is missing. */
const useAddDailyItem = () => {
  // `undefined` until the items load
  const date = $derived.by(() => {
    const items = getDaily().current;
    if (items) {
      return oldestMissing(
        items.map((item) => item.date),
        getToday(),
      );
    }
  });

  const action = async () => {
    if (date) {
      return await createDailyItem({ date });
    }
  };

  return useAction({
    isDisabled: getter(() => date === undefined),
    action,
  });
};

const upload = async (file: globalThis.File | undefined) => {
  if (!file) {
    return null;
  }
  const stored = await files.upload(file);
  return stored.id;
};

export class DailyItemEdit extends ResourceEditor<DailyItem, DailyItemValues> {
  protected readonly transform = transform;
  readonly component = Page;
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

  // Added at once, not edited in the "Add new" floater first
  protected readonly add = useAddDailyItem();
  protected readonly create = undefined;

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      const { file, ...rest } = dirty;
      if (file) {
        await saveDailyItem({ ...rest, id, fileId: await upload(file.file) });
      } else {
        await saveDailyItem({ ...rest, id });
      }
    }
  };

  protected readonly destroy = async (id: string) => {
    await deleteDailyItem({ id });
  };
}
