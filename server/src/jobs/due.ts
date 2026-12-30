// When a job that runs by its `every` is next due.
import type { JobDay, JobInterval, JobTime } from './define.js';

/** The days of the week, by their number in `Temporal`, from 1. */
const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const HOUR_MS = 60 * 60 * 1000;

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
const toInstant = (timestamp: string) => {
  return Temporal.Instant.from(`${timestamp.replace(' ', 'T')}Z`);
};

const isLater = (a: Temporal.Instant, b: Temporal.Instant) => {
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
    return instant.add({ milliseconds: Math.round(every.hours * HOUR_MS) });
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
