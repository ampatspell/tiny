// The props kept with jobs, brought in line with their schemas as the app starts.
import type { Selectable } from 'kysely';
import type { DB } from '../database/schema.js';

type Row = Pick<Selectable<DB['jobs']>, 'id' | 'name' | 'props' | 'updatedAt'>;

/** Whether `a` is the one to keep, of two rows whose props are both `props` now: the one that changed last. */
const isKept = (a: Row, b: Row, props: string) => {
  if (a.updatedAt !== b.updatedAt) {
    return a.updatedAt > b.updatedAt;
  }
  // In the same second: the one that has them already, so that it's the same one at each start
  if (a.props === props || b.props === props) {
    return a.props === props;
  }
  return a.id > b.id;
};

/** `rows` by their name and the props that `toProps` gives, without those it gives none for. */
const groupRows = <R extends Row>(rows: R[], toProps: (row: R) => string | undefined) => {
  const groups = new Map<string, { props: string; rows: R[] }>();
  for (const row of rows) {
    const props = toProps(row);
    if (props === undefined) {
      continue;
    }
    const key = JSON.stringify([row.name, props]);
    const group = groups.get(key);
    if (group) {
      group.rows.push(row);
    } else {
      groups.set(key, { props, rows: [row] });
    }
  }
  return [...groups.values()];
};

/**
 * What to change so that each row has the props `toProps` gives, such as with a default that its schema has since:
 * `undefined` for a row to leave alone. If several come out the same, the one that changed last gets them, and the others
 * are its `duplicates`, with props of their own still, as a name and props are only in one row.
 */
export const updateProps = <R extends Row>(rows: R[], toProps: (row: R) => string | undefined) => {
  const changed: { id: string; props: string }[] = [];
  const duplicates: R[] = [];
  for (const { props, rows: same } of groupRows(rows, toProps)) {
    const [first, ...rest] = same;
    let kept = first;
    for (const row of rest) {
      if (isKept(row, kept, props)) {
        kept = row;
      }
    }
    const others = same.filter((row) => row !== kept);
    duplicates.push(...others);
    if (kept.props === props) {
      continue;
    }
    changed.push({ id: kept.id, props });
    const holder = others.find((row) => row.props === props);
    if (holder) {
      // It gives them up for the kept one's, which come out the same
      changed.push({ id: holder.id, props: kept.props });
    }
  }
  return { changed, duplicates };
};
