---
'@ampatspell/tiny-cli': minor
'@ampatspell/tiny': minor
---

`tiny generate` adds everything `tiny scaffolds` did, and `tiny scaffolds` is gone: `tiny generate bootstrap`,
`docker`, `message`, `galleries`, `users` and `emails`, beside `migration`, `email`, `single`, `list` and `daily`. One
that takes a name asks for it if it isn't given; the others ask nothing but before overwriting a file.

Its templates ship with the CLI, in `cli/templates`, in place of the playground's files loaded from GitHub: it works
offline, and adds what its version knows. The app's files are parsed with `@sveltejs/sv-utils` (in place of ts-morph)
and edited as text where it says, so they keep their formatting. The playground's `src/scaffold.json` and
`src/generate.json` are gone, with its `single` and `list` resources and
`templates`: a CLI from before this release can't scaffold or generate from GitHub any more.
