import { entities as appEntities } from 'virtual:tiny/client';
import type { Entity } from './define.ts';

/** The app's entities (`src/tiny/entities.ts`), in sidebar order; none when it has no such file. */
export const entities = (appEntities ?? []) as Entity[];

/** The entity named in a URL (its table), if there is one. */
export const findEntity = (name: string): Entity | undefined => entities.find((entity) => entity.table === name);

/** The entity for a table the server vouched for (`getEntity`). */
export const entityFor = ({ table }: { table: string }): Entity => {
  const entity = findEntity(table);
  if (!entity) {
    throw new Error(`[tiny] There is no entity '${table}'`);
  }
  return entity;
};
