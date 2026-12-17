---
'@ampatspell/tiny-cli': minor
---

The message from `tiny generate message` has a text color, chosen in its editor, black to start with.

An app that has the message already keeps its `create_message` migration, also with `--overwrite`, which replaces the rest. Add the column first: `tiny generate migration add message text color`, with `db.schema.alterTable('message').addColumn('text_color', 'text', (column) => column.notNull().defaultTo('#000000')).execute()` in its `up`.
