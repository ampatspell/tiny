---
'@ampatspell/tiny': minor
---

Breaking: `@ampatspell/tiny` exports only the modules that apps are meant to import, not every file. What the docs and the generators' templates use is still there, as are all icons, and `page/page.svelte`, `page/section.svelte`, `button/button.svelte` and `placeholder.svelte`, for an app's own pages in the admin, and `json.svelte` and `utils/set-global`, for debugging. The parts the admin itself is made of, such as `dropdown`, `floating`, `calendar` and `sidebar`, can't be imported any more. `scripts/public.ts` lists what can.

`@ampatspell/tiny/database` has only the types of the server's tables. Gone from modules that stay, as nothing used them: `firstObject` (`utils/array`), `pick`, `split` and `hasValues` (`utils/object`), `capitalize` and `pluralize` (`utils/string`), `QueryResponse`, `Unpack` and `Point` (`utils/utils`), and `hashCodeTag` and `noCloneTag` (`files.svelte`).

What is public has docs, which editors show: components' props, validators, files, actions and the rest. What's marked `@internal` is for tiny itself.
