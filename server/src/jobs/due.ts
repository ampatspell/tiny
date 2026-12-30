// When a job that runs by its `every` is next due.
import { toInstant, toTimestamp } from '../database/sql.js';
import type { JobDay, JobDuration, JobEvery, JobInterval, JobTime } from './define.js';

/** The days of the week, by their number in `Temporal`, from 1. */
const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const MINUTE_MS = 60 * 1000;

/** The longest interval, or time until a job is tried again, a year: a mistake, if it's longer. */
const MAX_WAIT_MS = 366 * 24 * 60 * MINUTE_MS;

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

/**
 * How many milliseconds `duration` is, `NaN` if it isn't one: its type says so, but not of any number, nor of a value
 * from JavaScript.
 */
export const toMilliseconds = (duration: JobDuration) => {
  const isValid = Object.entries(duration).every(([key, value]) => {
    const isAmount = value === undefined || (typeof value === 'number' && value >= 0);
    return (key === 'hours' || key === 'minutes') && isAmount;
  });
  if (!isValid) {
    return NaN;
  }
  const { hours = 0, minutes = 0 } = duration;
  return Math.round((hours * 60 + minutes) * MINUTE_MS);
};

/** Whether a job can wait for `duration`: from a minute to a year. */
export const isWait = (duration: JobDuration) => {
  const milliseconds = toMilliseconds(duration);
  return milliseconds >= MINUTE_MS && milliseconds <= MAX_WAIT_MS;
};

const toCount = (count: number, what: string) => {
  if (count === 1) {
    return `1 ${what}`;
  }
  return `${count} ${what}s`;
};

/** `duration` for people, however it's written: `15 minutes`, `24 hours`, `1 hour 30 minutes`. */
export const describeDuration = (duration: JobDuration) => {
  const total = toMilliseconds(duration) / MINUTE_MS;
  const hours = Math.floor(total / 60);
  const minutes = Number((total % 60).toFixed(2));
  if (hours === 0) {
    return toCount(minutes, 'minute');
  }
  if (minutes === 0) {
    return toCount(hours, 'hour');
  }
  return `${toCount(hours, 'hour')} ${toCount(minutes, 'minute')}`;
};

export const addDuration = (instant: Temporal.Instant, duration: JobDuration) => {
  return instant.add({ milliseconds: toMilliseconds(duration) });
};

/** Whether `every` is an interval, not a time of day or `'start'`. */
export const isInterval = (every: JobEvery): every is JobInterval => {
  return every !== 'start' && (every.hours !== undefined || every.minutes !== undefined);
};

/** Whether `every` is one that a job can have: its type says so, but not of a value that's cast, or from JavaScript. */
export const isEvery = (every: JobEvery) => {
  if (every === 'start') {
    return true;
  }
  if (isInterval(every)) {
    return isWait(every);
  }
  const entries = Object.entries(every);
  if (entries.length !== 1) {
    return false;
  }
  const [[key, value]] = entries as [[string, unknown]];
  const isDay = key === 'day' || WEEKDAYS.includes(key);
  return isDay && typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
};

/**
 * When a job runs by its `every`, for people: `each 24 hours`, `each Monday at 07:00, Europe/Riga`.
 *
 * @internal
 */
export const describeEvery = (every: JobEvery, timezone: string) => {
  if (every === 'start') {
    return 'each time the app starts';
  }
  if (isInterval(every)) {
    // `each hour`, not `each 1 hour`
    return `each ${describeDuration(every).replace(/^1 (hour|minute)$/, '$1')}`;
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

/** Whether `instant` is still to come. */
export const isToCome = (instant: Temporal.Instant) => {
  return isLater(instant, Temporal.Now.instant());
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
  if (isInterval(every)) {
    return addDuration(instant, every);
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
  if (isInterval(every)) {
    return now;
  }
  return nextAfter(now, every, timezone);
};
