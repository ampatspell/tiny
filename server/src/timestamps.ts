// Timestamps of what's logged, once a server is made: not in the browser, nor in what `tiny` prints. No Node in it, as
// `errors.ts` has none.

const DATE_AND_TIME = {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
} as const;

let format: Intl.DateTimeFormat | undefined;

/**
 * Has `withTimestamp()` add the time from now on, for the whole process: in `timeZone`, or if it's `undefined`, the
 * local time with its offset.
 */
export const stampLogs = (timeZone: string | undefined) => {
  // Swedish, as its dates are ISO 8601's
  format = new Intl.DateTimeFormat('sv-SE', {
    ...DATE_AND_TIME,
    ...(timeZone ? { timeZone } : { timeZoneName: 'longOffset' }),
  });
};

/**
 * `text` to log, after the time once `stampLogs()` is called: `2026-12-29 15:29:04 [tiny] …`, or
 * `2026-12-29 15:29:04+02:00 [tiny] …` without a time zone set.
 *
 * @internal
 */
export const withTimestamp = (text: string) => {
  if (!format) {
    return text;
  }
  // An offset is ` GMT−05:00`, with a minus sign that isn't ASCII's
  const time = format.format(new Date()).replace(' GMT', '').replace('−', '-');
  return `${time} ${text}`;
};
