---
'@ampatspell/tiny': minor
'@ampatspell/tiny-cli': minor
---

`defineResources` and `defineEmails` take a callback that returns an object of resources or emails, each named by its
key, in place of builders handed to it and an array. `list` and `single` are imported from
`@ampatspell/tiny/resources/define`, `email` from `@ampatspell/tiny/emails`, and take no name:

- `defineResources(({ list }) => [list('galleries', { … })])` becomes `defineResources(() => ({ galleries: list({ … }) }))`;
- `defineEmails(({ email }) => [email('welcome', { … })])` becomes `defineEmails(() => ({ welcome: email({ … }) }))`.

`tiny scaffolds` and `tiny generate` add their entries to the object, importing `list`, `single` or `email` beside
`defineResources` or `defineEmails`.
