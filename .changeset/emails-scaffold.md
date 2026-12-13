---
'@ampatspell/tiny-cli': minor
---

`tiny scaffolds emails` registers the backend's emails resource, `emails: emails()`, in `src/tiny/resources.ts`. A
resource scaffold's entry can now call a resource the backend defines, as well as `list` or `single`.
