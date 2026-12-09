import { entities as appEntities } from 'virtual:tiny/client';
import type { Entity } from './define';

/** The app's entities (`src/tiny/entities.ts`), in sidebar order; none when it has no such file. */
export const entities = (appEntities ?? []) as Entity[];

/** The entity named in a URL, if there is one. */
export const findEntity = (name: string): Entity | undefined => entities.find((entity) => entity.name === name);

/** The entity for a name the server vouched for (`getEntity`). */
export const entityFor = ({ name }: { name: string }): Entity => {
  const entity = findEntity(name);
  if (!entity) {
    throw new Error(`[tiny] There is no entity '${name}'`);
  }
  return entity;
};
