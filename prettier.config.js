// Shared Prettier config for every workspace package (found by searching upward from each file).
/** @type {import('prettier').Config} */
export default {
  printWidth: 120,
  singleQuote: true,
  quoteProps: 'consistent',
  trailingComma: 'all',
  plugins: ['prettier-plugin-svelte'],
  overrides: [
    { files: '*.svelte', options: { parser: 'svelte' } },
    // Its code is wrapped for half the page's width
    { files: 'website/src/lib/landing/index.md', options: { embeddedLanguageFormatting: 'off' } },
  ],
};
