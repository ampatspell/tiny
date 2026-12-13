---
'@ampatspell/tiny-cli': minor
---

`tiny scaffolds emails` registers the backend's emails resource, `emails({ list })`, in `src/tiny/resources.ts`. A
resource scaffold's entry can now be a call to a resource the backend defines, by the scaffold's name, as well as
`list('name', …)` or `single('name', …)`.
