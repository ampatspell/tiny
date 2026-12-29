---
'@ampatspell/tiny': minor
---

Breaking: the admin fills the app's `body`, instead of covering the window. The app's root layout has to render the pages with nothing around them: what it has beside them, such as a header, shows beside the admin too, so what's for the site alone goes in the layout of a route group.

Breaking: the admin no longer undoes all of the app's styles, but has a reset of its own. An app's global styles, such as a `.card {}`, also show in the admin, where neither its reset nor a component there sets the same: keep them under a class of the app's pages.

`@ampatspell/tiny/reset.scss` is only for an app's own pages: the admin doesn't need it. It makes `body` at least as high as the window, where it was exactly as high, so that it's as high as a longer page.

The admin's class is `.tiny`, not `.tiny-backend`. A `tiny.svelte` in another only renders its children, so one in an app's root layout is for the app's pages and the admin both.

Markdown's faded text, borders and inline code's background are of the text's color, not black, so they show on a dark page too.
