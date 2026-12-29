import * as v from 'valibot';

/** The cookie that what's picked is kept in. The browser reads it too, so it isn't `httpOnly`. */
export const COLOR_SCHEME_COOKIE = 'tiny-color-scheme';

/** What can be picked. */
export const PickedColorSchemeSchema = v.picklist(['system', 'light', 'dark']);

/** What's picked: light or dark, or as the system is. */
export type PickedColorScheme = v.InferOutput<typeof PickedColorSchemeSchema>;

const CookieSchema = v.fallback(PickedColorSchemeSchema, 'system');

/** What's picked, from the cookie's value: as the system is, if there's none or it isn't valid. */
export const parseColorScheme = (value: string | undefined) => {
  return v.parse(CookieSchema, value);
};
