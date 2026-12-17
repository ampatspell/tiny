---
'@ampatspell/tiny': minor
---

The admin's controls have names, for screen readers and coding agents:

- Icon buttons and the navigation's links are named as their tooltips, such as "Add new", and those without one by what they do, such as "Previous month".
- Dropdowns, dates, colors and files are named by their field and its value, such as "Status: Draft", and a calendar's days by date.
- Markdown's buttons, and their tooltips, name their field: "Format body", "Preview body".
- They also say which link, option or day is the current one, and whether a dropdown, date, file or sidebar is open.

In an app's own components, `label` names a `Button` with an icon in place of text, an `Icon`, an `Input` without a `<label>`, and a `Dropdown`, `Date`, `Color` or `File`. A `Button` that opens something takes `isExpanded`.

`@ampatspell/tiny/fields/fields/-preview.svelte` is now `-string-preview.svelte`.
