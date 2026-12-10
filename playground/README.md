# playground

A sample app with tiny embedded, for working on tiny. `npm run dev` at the repository root runs it at
http://localhost:5173, with the admin at http://localhost:5173/_admin. It logs each query and file operation
(`tiny({ logging: true })`).

It has three sections, which are also the scaffolds `tiny scaffolds` copies into other apps:

- `messages`: an index page that renders a message over a background photo;
- `galleries`: photo galleries, each with a public page at `/galleries/<permalink>`;
- `users`: user accounts and their roles.

[scaffold.json](scaffold.json) lists each scaffold's files, the icon it is registered with and the thumbnails it uses.
When you change a section's files, update it too.

Run the `tiny` command here with `npm run tiny` (or `npm run tiny -w playground` from the root).

[bootstrap/README.md](bootstrap/README.md) is the README `tiny scaffolds bootstrap` copies into an app: about tiny,
its files and commands.
