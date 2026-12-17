---
'@ampatspell/tiny': minor
---

The admin's popups work from the keyboard. A dropdown, a date's calendar, a file's menu and a confirmation take the focus when they open, and give it back when they close.

- In a dropdown or a file's menu, the up and down arrow keys, Home and End move between the options.
- In a calendar, the arrow keys move by a day or a week, Home and End to the ends of the week, and Page Up and Page Down by a month. Its days are one Tab stop, not 42.
- A confirmation starts on Cancel.

`takeFocus`, `moveFocus` and `onKeys`, from `@ampatspell/tiny/utils/focus`, do the same for an app's own.
