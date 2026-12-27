---
'@ampatspell/tiny': minor
---

The admin has dark colors, and follows the system's. A switch in the dashboard's header picks light or dark instead, for that browser. Its text is `--tiny-color` everywhere, a little lighter than the black it was. `tokens.scss` has the dark colors too, for an app's pages that set a `color-scheme`.

Most tokens derive from a few others: changing `--tiny-color` or `--tiny-background-color`, for one, changes the borders and the faded text with it.
