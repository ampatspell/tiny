import { defineTheme } from '@ampatspell/tiny/theme';

// How tiny looks, in the admin and, as tokens such as `var(--tiny-color)`, on the app's pages. These are tiny's own: change
// or remove any, as what's left out is tiny's too. Its other colors, such as a border's or a button's, mostly follow from
// these, but can be set as well: an editor suggests their names. `dark: null` is for no dark one, and no switch to it in the
// dashboard, and `light: null` for no light one
export default defineTheme(() => ({
  light: {
    colors: {
      'background-color': '#fff',
      'color': '#4d4d4c',
      'accent-color': '#ff6660',
      'critical-color': '#c82829',
    },
    // One of Shiki's themes, for the admin's highlighted code
    highlight: 'one-light',
  },
  dark: {
    colors: {
      'background-color': '#282c34',
      'color': '#d7dae0',
      'accent-color': '#ff6660',
      'critical-color': '#e06c75',
    },
    highlight: 'nord',
  },
  font: {
    // From Google Fonts: a font to use is loaded here, and named in `font-family`
    'load': { families: { 'Ubuntu Mono': { wght: [400, 700] } }, display: 'swap' },
    'font-family': "'Ubuntu Mono', monospace",
    'font-size': '15px',
    'font-size-medium': '14px',
    'font-size-small': '13px',
  },
}));
