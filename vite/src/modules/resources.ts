/**
 * `virtual:tiny/resources`: the app's resources (`resources.ts`). A module of its own, imported only by the backend's
 * registry: the app's resources extend the backend's modules (`ResourceEditor`), so any of those importing it would be
 * a cycle.
 */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const resourcesModule = defineVirtualModule('virtual:tiny/resources', () => {
  return dedent`
    export const resources = ${appDefault('resources.ts')} ?? [];
  `;
});
