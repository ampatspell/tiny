// When a job that runs by its `every` is next due.
import type { JobDay, JobEvery, JobInterval, JobTime } from './define.js';

/** The days of the week, by their number in `Temporal`, from 1. */
const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const HOUR_MS = 60 * 60 * 1000;

/** The longest interval, or time until a job is tried again, a year: a mistake, if it's longer. */
const MAX_HOURS = 366 * 24;

export type DueOptions = {
  /** When the job runs, by its definition. */
  every: JobInterval | JobTime;
  /** When it was last started, as its row has it. */
  startedAt: string | null;
  /**
   * What it's counted from if that's later, as its row has it: when the app first had the job or was restored, or the run
   * that was skipped, which can be still to come.
   */
  countedFrom: string | null;
  /** The app's time zone, such as `Europe/Riga`. */
  timezone: string;
  now: Temporal.Instant;
};

/** A time as the database has it, in UTC: `2026-12-30 00:45:58`. */
export const toInstant = (timestamp: string) => {
  return Temporal.Instant.from(`${timestamp.replace(' ', 'T')}Z`);
};

/** `instant` as the database has it, in whole seconds: what's left of one is dropped, as SQLite does. */
export const toTimestamp = (instant: Temporal.Instant) => {
  return instant.toString({ smallestUnit: 'second' }).replace('T', ' ').replace('Z', '');
};

/**
 * When `at` is, as the database has it, in whole seconds: the next one, as it isn't to be early. `undefined` if it's
 * now or has passed.
 */
export const toLaterTimestamp = (at: Date) => {
  if (at.getTime() <= Date.now()) {
    return;
  }
  const instant = Temporal.Instant.fromEpochMilliseconds(at.getTime());
  return toTimestamp(instant.round({ smallestUnit: 'second', roundingMode: 'ceil' }));
};

/** The last moment a job can be started at: later years have more digits, so they'd come first as text. */
const MAX_AT_MS = Date.UTC(9999, 11, 31);

/** Whether a job can be started at `at`: not if it's an `Invalid Date`, or something else from JavaScript. */
export const isAt = (at: Date) => {
  return at instanceof Date && at.getTime() <= MAX_AT_MS;
};

/** Whether a job can wait for that many hours: from a minute to a year. Its type says a number, but any. */
export const isHours = (hours: unknown) => {
  return typeof hours === 'number' && hours * 60 >= 1 && hours <= MAX_HOURS;
};

export const addHours = (instant: Temporal.Instant, hours: number) => {
  return instant.add({ milliseconds: Math.round(hours * HOUR_MS) });
};

/** Whether `every` is one that a job can have: its type says so, but not of a value that's cast, or from JavaScript. */
export const isEvery = (every: JobEvery) => {
  if (every === 'start') {
    return true;
  }
  const entries = Object.entries(every);
  if (entries.length !== 1) {
    return false;
  }
  const [[key, value]] = entries as [[string, unknown]];
  if (key === 'hours') {
    return isHours(value);
  }
  const isDay = key === 'day' || WEEKDAYS.includes(key);
  return isDay && typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
};

/** When a job runs by its `every`, for the log: `each 24 hours`, `each Monday at 07:00, Europe/Riga`. */
export const describeEvery = (every: JobEvery, timezone: string) => {
  if (every === 'start') {
    return 'each time the app starts';
  }
  if (every.hours === 1) {
    return 'each hour';
  }
  if (every.hours !== undefined && every.hours < 1) {
    return `each ${Math.round(every.hours * 60)} minute(s)`;
  }
  if (every.hours !== undefined) {
    return `each ${every.hours} hours`;
  }
  const [[day, time]] = Object.entries(every) as [[JobDay, string]];
  if (day === 'day') {
    return `each day at ${time}, ${timezone}`;
  }
  return `each ${day.charAt(0).toUpperCase()}${day.slice(1)} at ${time}, ${timezone}`;
};

/** Whether `a` is after `b`. */
export const isLater = (a: Temporal.Instant, b: Temporal.Instant) => {
  return Temporal.Instant.compare(a, b) > 0;
};

/** The first time after `instant` that it's `time` in `timezone`, on `day`. */
const nextTime = (instant: Temporal.Instant, day: JobDay, time: string, timezone: string) => {
  const plainTime = Temporal.PlainTime.from(time);
  // From the day before, as a time that's skipped as clocks change, and so runs later, can be on the next day
  let date = instant.toZonedDateTimeISO(timezone).toPlainDate().subtract({ days: 1 });
  while (true) {
    if (day === 'day' || WEEKDAYS[date.dayOfWeek - 1] === day) {
      const due = date.toZonedDateTime({ timeZone: timezone, plainTime }).toInstant();
      if (isLater(due, instant)) {
        return due;
      }
    }
    date = date.add({ days: 1 });
  }
};

/** When a job is due that last ran at `instant`. */
const nextAfter = (instant: Temporal.Instant, every: JobInterval | JobTime, timezone: string) => {
  if (every.hours !== undefined) {
    return addHours(instant, every.hours);
  }
  const [[day, time]] = Object.entries(every) as [[JobDay, string]];
  return nextTime(instant, day, time, timezone);
};

/**
 * When a job is next due: a time that has passed if it's due already, however many runs it missed. Counted from its last
 * start, or from `countedFrom` if that's later. With neither, one with an interval is due now, and one at a time of day
 * at the first such time.
 */
export const nextDue = ({ every, startedAt, countedFrom, timezone, now }: DueOptions) => {
  const counted: Temporal.Instant[] = [];
  if (startedAt !== null) {
    const started = toInstant(startedAt);
    // One later than now is by a clock that was wrong
    if (!isLater(started, now)) {
      counted.push(started);
    }
  }
  if (countedFrom !== null) {
    const from = toInstant(countedFrom);
    // The run that was skipped is the next one. Up to one more, as it can be a little later than that is now, such as if
    // the time zone has changed: further than that is by a clock that was wrong
    const latest = nextAfter(nextAfter(now, every, timezone), every, timezone);
    if (!isLater(from, latest)) {
      counted.push(from);
    }
  }
  const last = counted.sort(Temporal.Instant.compare).at(-1);
  if (last) {
    return nextAfter(last, every, timezone);
  }
  if (every.hours !== undefined) {
    return now;
  }
  return nextAfter(now, every, timezone);
};
