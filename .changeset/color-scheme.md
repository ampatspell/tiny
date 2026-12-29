---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
---

The admin has dark colors, and follows the system's. A switch in the dashboard's header picks light or dark instead, for that browser, in a cookie, `tiny-color-scheme`, so that the server renders an app's pages in `tiny.svelte` with it too, unless the app's theme has only one. Its text is `--tiny-color` everywhere, a little lighter than the black it was. An app's pages have the dark colors too if they set a `color-scheme` on `:root`: without one they're light.

Most tokens derive from a few others: changing `--tiny-color` or `--tiny-background-color`, for one, changes the borders and the faded text with it. A regular button and a tooltip have tokens of their own, `--tiny-button-background-color`, `--tiny-tooltip-background-color`, …: in the dark they are a little lighter than the page. A checked checkbox and a calendar's selected day are too, with `--tiny-checked-background-color`. So are inputs, and what looks like one, such as a dropdown: `--tiny-input-background-color`. A popup's is `--tiny-card-background-color`.
