---
'@ampatspell/tiny': minor
---

Unsaved edits are kept when someone else saves, also in "Add new". An editor whose class field read reactive state, such as `isAdmin = useCurrentUser().current?.role === 'admin'`, was made again when that changed, and lost them. Such a field now keeps the value it was made with: make it `$derived` to follow changes.
