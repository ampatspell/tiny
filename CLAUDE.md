# Notes for Claude

- Changesets: for now, mark every changeset `minor`, fixes included, never `patch`. See Releases in README.md.
- Before committing, run `npm run flc` (format, check, lint) at the root.
- Version commits from `npm run version-packages` are titled `Version packages <version>`.
- The CLI's scaffolds (`cli/src/commands/scaffolds`) load `playground/scaffold.json` and the playground's files from
  GitHub `main`, not from the local checkout. A scaffold change only reaches the CLI once it's pushed.
- A published CLI only knows its own generators, and reads whatever `scaffold.json` is on `main`. Renaming or removing
  a generator breaks older CLIs, and a scaffold naming a new generator breaks them too. Release the CLI before pushing
  a `scaffold.json` that needs it.
