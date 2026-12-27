import type { ElementContent } from 'hast';
import {
  createHighlighterCore,
  getTokenStyleObject,
  stringifyTokenStyle,
  type HighlighterCore,
  type ThemeRegistrationAny,
  type ThemedTokenWithVariants,
} from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import { bundledLanguages } from 'shiki/langs';
import { bundledThemes } from 'shiki/themes';
import type { MarkdownTheme } from './define';

// Loaded by `parse.ts` only when it parses a fenced block with a theme: Shiki, its languages' names, and those of
// its themes, come with this module. One highlighter for the process, its languages and themes loaded as they're used

// The JavaScript engine, which needs no WASM: `forgiving` skips the patterns of a grammar it can't take, and highlights
// with the rest
const highlighter = createHighlighterCore({
  langs: [],
  themes: [],
  engine: createJavaScriptRegexEngine({ forgiving: true }),
});

// A theme of Shiki's or the app's, the name or the function, by the promise of the name it's loaded as; `undefined` if it
// didn't load, which is dropped, so a later parse tries again
const themes = new Map<MarkdownTheme, Promise<string | undefined>>();
// The themes of the app's own loaded so far, for their names
let ownThemes = 0;

// Each language by the promise of whether it loaded; dropped if it didn't, as a theme is
const languages = new Map<string, Promise<boolean>>();

// Languages a block failed to highlight in, as Shiki's grammar threw: their blocks are `text` from then on
const broken = new Set<string>();

// Loads a theme once, under a name of tiny's for one of the app's own: Shiki keys themes by their `name`, which two of
// the app's could share, or a bundled theme's
const loadTheme = (shiki: HighlighterCore, theme: MarkdownTheme) => {
  const loading = themes.get(theme);
  if (loading) {
    return loading;
  }
  const load = async () => {
    try {
      if (typeof theme === 'string') {
        if (!Object.hasOwn(bundledThemes, theme)) {
          throw new Error(`Shiki has no theme named ${theme}`);
        }
        await shiki.loadTheme(bundledThemes[theme]);
        return theme;
      }
      const resolved = await theme();
      const registration = ('default' in resolved ? resolved.default : resolved) as ThemeRegistrationAny;
      ownThemes += 1;
      const name = `tiny-${ownThemes}`;
      await shiki.loadTheme({ ...registration, name });
      return name;
    } catch (error) {
      themes.delete(theme);
      console.error('Markdown: a theme for highlighting failed to load', error);
      return undefined;
    }
  };
  const promise = load();
  themes.set(theme, promise);
  return promise;
};

// Loads a language Shiki has, once, with those it embeds
const loadLanguage = (shiki: HighlighterCore, language: string) => {
  const loading = languages.get(language);
  if (loading) {
    return loading;
  }
  const load = async () => {
    try {
      await shiki.loadLanguage(bundledLanguages[language as keyof typeof bundledLanguages]);
      return true;
    } catch (error) {
      languages.delete(language);
      console.error(`Markdown: the language ${language} failed to load for highlighting`, error);
      return false;
    }
  };
  const promise = load();
  languages.set(language, promise);
  return promise;
};

/** Whether Shiki has a language by this name, an alias included, such as `ts`; lowercased. */
const isLanguage = (language: string) => {
  return Object.hasOwn(bundledLanguages, language);
};

// As CSS has a color of one theme, or of a light and a dark one, which then follows `color-scheme`
const toColor = (colors: (string | undefined)[]) => {
  const [light, dark] = colors;
  if (colors.length < 2 || light === dark) {
    return light;
  }
  return `light-dark(${light ?? 'inherit'}, ${dark ?? 'inherit'})`;
};

// A token as a `span` in its color. Of two themes, it's bold or italic only if it is in both: CSS has no `light-dark()`
// for that. Not Shiki's own `codeToHast`, which leaves that out, or adds variables for it to each token
const toSpan = ({ content, variants }: ThemedTokenWithVariants): ElementContent => {
  const text = { type: 'text', value: content } as const;
  if (!content.trim()) {
    return text;
  }
  const styles = Object.values(variants);
  const color = toColor(styles.map((style) => style.color));
  const fontStyle = styles.map((style) => style.fontStyle ?? 0).reduce((shared, style) => shared & style);
  const style = stringifyTokenStyle(getTokenStyleObject({ color, fontStyle }));
  return style ? { type: 'element', tagName: 'span', properties: { style }, children: [text] } : text;
};

/**
 * Loads the highlighter, `themes` and `languages`, those Shiki has, and resolves to a function that highlights a block
 * of code with them, synchronously: its lines, and the `style` of the block's `pre`, the theme's background and
 * foreground. `themes` is one, or a light and a dark one, between which `color-scheme` picks as the code renders. A block
 * in a language that didn't load, or that Shiki doesn't have, is `text`, in those colors. Resolves to `undefined` if a
 * theme didn't load: code is plain then.
 */
export const prepare = async (themes: MarkdownTheme[], names: string[]) => {
  const shiki = await highlighter;
  const [loadedThemes, loaded] = await Promise.all([
    Promise.all(themes.map((theme) => loadTheme(shiki, theme))),
    Promise.all(
      names.filter(isLanguage).map(async (language) => ({ language, isLoaded: await loadLanguage(shiki, language) })),
    ),
  ]);
  const registered = loadedThemes.filter((name) => name !== undefined);
  if (registered.length < themes.length) {
    return undefined;
  }
  const available = new Set(loaded.filter(({ isLoaded }) => isLoaded).map(({ language }) => language));

  const resolved = registered.map((name) => shiki.getTheme(name));
  const background = toColor(resolved.map((theme) => theme.bg));
  const foreground = toColor(resolved.map((theme) => theme.fg));
  const style = `background-color:${background};color:${foreground}`;
  // By what `variants` has each token's style as, in this order
  const byIndex = Object.fromEntries(registered.map((name, idx) => [idx, name]));

  // The block's `pre`'s style and the code's children, `span.line…`
  const toBlock = (code: string, lang: string) => {
    const lines = shiki.codeToTokensWithThemes(code, { lang, themes: byIndex });
    const children = lines.flatMap((tokens, idx): ElementContent[] => {
      const line: ElementContent = {
        type: 'element',
        tagName: 'span',
        properties: { class: 'line' },
        children: tokens.map(toSpan),
      };
      return idx > 0 ? [{ type: 'text', value: '\n' }, line] : [line];
    });
    return { style, children };
  };

  const highlight = (code: string, language: string | null | undefined) => {
    const lowercased = language?.toLowerCase();
    if (lowercased && available.has(lowercased) && !broken.has(lowercased)) {
      try {
        return toBlock(code, lowercased);
      } catch (error) {
        broken.add(lowercased);
        console.error(`Markdown: highlighting ${lowercased} failed, its blocks are plain`, error);
      }
    }
    return toBlock(code, 'text');
  };

  return highlight;
};
