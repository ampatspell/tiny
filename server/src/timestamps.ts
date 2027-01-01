// Timestamps of what's logged, once a server is made: not in the browser, nor in what `tiny` prints. No Node in it, as
// `errors.ts` has none.

/** The time zone of the time, and whether that has its offset; `undefined` until `stampLogs()` is called. */
let stamp: { timeZone: string; offset: 'auto' | 'never' } | undefined;

/** Whether there's a time zone by that name, such as `Europe/Riga` or `UTC`. */
export const isTimeZone = (timeZone: string) => {
  try {
    // Not by `Temporal`, which also takes a full date and time, such as `2026-01-01T00:00Z`, for its time zone
    new Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
};

/**
 * Has `withTimestamp()` add the time from now on, for the whole process: in `timeZone`, or if it's `undefined`, the
 * local time with its offset. Throws if there's no such time zone.
 */
export const stampLogs = (timeZone: string | undefined) => {
  if (timeZone === undefined) {
    stamp = { timeZone: Temporal.Now.timeZoneId(), offset: 'auto' };
    return;
  }
  // Now, not at the first message
  if (!isTimeZone(timeZone)) {
    throw new Error(`[tiny] The timezone has to be one such as "Europe/Riga" or "UTC", not "${timeZone}"`);
  }
  stamp = { timeZone, offset: 'never' };
};

/**
 * `instant` for a message, as the time that messages start with: `2026-12-29 15:29:04`, or `2026-12-29 15:29:04+02:00`
 * without a time zone set. In UTC until `stampLogs()` is called.
 */
export const toLogTime = (instant: Temporal.Instant) => {
  const { timeZone, offset } = stamp ?? { timeZone: 'UTC', offset: 'auto' };
  const time = instant.toZonedDateTimeISO(timeZone);
  return time.toString({ smallestUnit: 'second', timeZoneName: 'never', offset }).replace('T', ' ');
};

/**
 * `text` to log, after the time once `stampLogs()` is called: `2026-12-29 15:29:04 [tiny] …`, or
 * `2026-12-29 15:29:04+02:00 [tiny] …` without a time zone set.
 *
 * @internal
 */
export const withTimestamp = (text: string) => {
  // In the browser too, which may have no `Temporal`
  if (!stamp) {
    return text;
  }
  return `${toLogTime(Temporal.Now.instant())} ${text}`;
};
