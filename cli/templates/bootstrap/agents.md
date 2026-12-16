## Tiny

This app embeds [tiny](https://github.com/ampatspell/tiny), `@ampatspell/tiny`: a backend with an admin UI at `/_admin`,
a SQLite database (Kysely), users with roles, and file uploads. What the app adds to it is in `src/tiny`.

Before working on anything that uses it, read its guide, `node_modules/@ampatspell/tiny/agents.md`, which comes with the
installed version: how to add what the admin edits, the rules, and how to sign in and check a change. Claude Code imports
it here:

@node_modules/@ampatspell/tiny/agents.md

If you read nothing else:

- A remote function (`*.remote.ts`) is a public endpoint. Start each with `await assertRole('admin')`, or the roles it's
  for, from `@ampatspell/tiny/server`.
- Ask before running `npx tiny purge`, `restore` or `backup`.
- Run `npx tiny check` when a change is done.
