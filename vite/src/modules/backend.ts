/** `virtual:tiny/backend`: whether the backend is embedded. */
import dedent from 'dedent';
import { defineVirtualModule } from './define.js';

export const backendModule = defineVirtualModule('virtual:tiny/backend', (options) => {
  return dedent`
    export const embedded = ${JSON.stringify(options.backend)};
  `;
});
