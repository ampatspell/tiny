import type { Generator } from '../generator.js';

/** `tiny generate theme`: the app's `theme.ts`, which looks as tiny does until it's edited. */
export const theme: Generator = {
  hint: "a theme.ts to change tiny's colors, light and dark, and its font",
  description: [
    "Adds src/tiny/theme.ts, asking before it overwrites one: tiny's main colors, light and dark, the themes of the",
    "admin's highlighted code, and its font and text sizes. They are tiny's own, so nothing looks different until",
    "they're edited.",
  ].join('\n'),
  overwrites: true,
  run: async ({ workspace }) => {
    await workspace.copy('theme');
  },
};
