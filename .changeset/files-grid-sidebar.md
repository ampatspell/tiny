---
'@ampatspell/tiny': minor
---

A `FilesGrid`'s sidebar is on its right, and shows one form at a time: the selected photo's fields, or, while none is selected, the form's own, `general`. The page's header has the buttons, beside the editor's own: to add images and select all of them, or to delete, restore or deselect those selected. "Delete all" is gone, and `FilesGridLayout`'s `onClear` and `onRestore` with it: select all, then delete. Clicking the selected photo again clears the selection. A failed save shows the one with the error, and opens the sidebar if it's closed.
