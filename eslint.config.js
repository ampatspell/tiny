// Shared ESLint config for every workspace package (found by searching upward from each file).
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['**/node_modules/', '**/dist/', '**/build/', '**/.svelte-kit/', '**/package-lock.json']),
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  // turn off rules that conflict with Prettier (it owns formatting)
  prettier,
  svelte.configs.prettier,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    // TypeScript (svelte-check / tsc) already reports undefined identifiers
    rules: { 'no-undef': 'off' },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
    languageOptions: { parserOptions: { parser: ts.parser, extraFileExtensions: ['.svelte'] } },
  },
);
