# Getting started

A new app with tiny in it, then something of your own that the admin edits and the site shows: posts, with a title, a
date and a text in markdown.

You need [Node.js](https://nodejs.org) 22.17 or later, with npm.

## A new app

Create a SvelteKit app, then add tiny to it:

```sh
npx sv@latest create my-app --template minimal --types ts --add eslint prettier --install npm
cd my-app
npm install @ampatspell/tiny
npx tiny generate bootstrap --overwrite
npx tiny generate message --overwrite
npm run dev
```

`bootstrap` adds tiny to `vite.config.ts`, and what the app defines for it to `src/tiny`. `--overwrite` lets it replace
the new app's README and layout: leave it out in an app that has changes of its own. `message` adds a first thing to
edit.

Open http://localhost:5173/_admin. Click "Don't have an account yet?" and sign up: the first user becomes an admin. Then
open Message in the sidebar, change it and save it: http://localhost:5173 shows it.

The database and the files you upload are in the app's `.tiny` folder, which isn't in git.

## Posts of your own

Stop the dev server first: it runs new migrations by itself, and you're about to change one. Then generate a list called
`posts`:

```sh
npx tiny generate list posts
```

It adds the table's migration, the resource in `src/tiny/resources/posts`, and its entry in `src/tiny/resources.ts`. All
a post has so far is an `id`. The rest of this guide gives it a title, a date and a body, from the database to the page.

### The table

The migration has already run. Undo it, to add columns to it:

```sh
npx tiny rollback --yes
```

```ts
// src/tiny/migrations/<timestamp>_create_posts.ts
await db.schema
  .createTable('posts')
  .addColumn('id', 'text', (column) => column.primaryKey().notNull())
  .addColumn('title', 'text', (column) => column.notNull())
  .addColumn('date', 'text', (column) => column.notNull())
  .addColumn('body', 'text', (column) => column.notNull())
  .execute();
```

Run it again. This also writes the table's types, which the app's queries are checked against:

```sh
npx tiny types
```

Once a table has data you want to keep, leave its migration as it is, and add another with
`npx tiny generate migration <description>`.

### The remote functions

`posts.remote.ts` has what the admin loads and saves posts with. The list needs each post's title and date, the latest
post first:

```ts
// src/tiny/resources/posts/posts.remote.ts
export const getPosts = query(async () => {
  await assertRole('admin');
  return await getDatabase().selectFrom('posts').select(['id', 'title', 'date']).orderBy('date', 'desc').execute();
});

/** A post in the sidebar. */
export type PostsSummary = Awaited<ReturnType<typeof getPosts>>[number];
```

The commands take the new columns. Only their schemas change, not what's in them: all three for a new post, and for a
saved one, those that were edited.

```ts
export const createPostsItem = command(
  v.object({ title: v.string(), date: v.string(), body: v.string() }),
  async (values) => {
    // …
  },
);

export const savePostsItem = command(
  v.object({
    id: v.string(),
    title: v.optional(v.string()),
    date: v.optional(v.string()),
    body: v.optional(v.string()),
  }),
  async ({ id, ...changes }) => {
    // …
  },
);
```

Anyone can call a remote function, whatever page it's used on. That's why each one starts with `assertRole('admin')`.

### The list and the editor

In `posts.svelte.ts`, the list says what a new post starts with, and what each row shows. The editor says which fields a
post has:

```ts
// src/tiny/resources/posts/posts.svelte.ts
import { notBlank } from '@ampatspell/tiny/fields/models/validator.svelte';
import { createPostsItem, deletePostsItem, savePostsItem, type PostsItem, type PostsSummary } from './posts.remote';

export class PostsList extends ResourceList<PostsSummary, PostsItem> {
  readonly defaults: ResourceDefaults<PostsItem> = { title: '', date: '', body: '' };

  readonly label = (post: PostsSummary) => {
    return { label: post.title, description: post.date };
  };
}

export class PostsItemEdit extends ResourceEditor<PostsItem> {
  readonly component = Page;
  readonly title = $derived(this.data.title || this.resource.label);

  readonly fields = this.define(({ string, date }) => ({
    title: string('title', { autofocus: this.isNew, validator: notBlank }),
    date: date('date', { validator: notBlank }),
    body: string('body', { type: 'textarea', format: 'markdown', rows: 12 }),
  }));

  // … the rest stays as it is
}
```

`ResourceItem` isn't used any more: take it out of the imports.

### The form

`page.svelte` lays the fields out:

```svelte
<!-- src/tiny/resources/posts/page.svelte -->
<script lang="ts">
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import type { PostsItemEdit } from './posts.svelte';

  let { editor }: { editor: PostsItemEdit } = $props();
  let record = $derived(editor.fields.record);
</script>

<Form size="wide">
  <Content>
    <Fields field={record.title} />
    <Fields field={record.date} />
    <Fields field={record.body} />
  </Content>
</Form>
```

Run `npm run dev` again, and open Posts in the admin. "Add new", the button above the list, opens the form.

## On the site

The site's page needs a query that anyone may call, so it has no assert. Its comment says that's on purpose:

```ts
// src/tiny/resources/posts/posts.remote.ts
/** The posts, the latest first, for the site's page. Public: anyone may read them. */
export const getPublicPosts = query(async () => {
  return await getDatabase().selectFrom('posts').selectAll().orderBy('date', 'desc').execute();
});
```

```svelte
<!-- src/routes/posts/+page.svelte -->
<script lang="ts">
  import Markdown from '@ampatspell/tiny/markdown/markdown.svelte';
  import { getPublicPosts } from '#tiny/resources/posts/posts.remote.js';

  let posts = $derived(await getPublicPosts());
</script>

<svelte:head>
  <title>Posts</title>
</svelte:head>

{#each posts as post (post.id)}
  <article>
    <h2>{post.title}</h2>
    <time>{post.date}</time>
    <Markdown source={post.body} />
  </article>
{/each}
```

Your posts are at http://localhost:5173/posts.

Last, `npx tiny check` formats the app, checks its types, lints it and builds it.

## Where to go next

- `npx tiny generate` lists what else it can add, such as photo galleries, users or emails.
- [Resources](../resources.md) and [Fields](../fields.md): images, dropdowns, rows of a table of their own, and showing
  why a save failed.
- [Access](../access.md): letting editors into the admin, and closing sign-up.
- [Running the app](../running.md), and
  [`tiny generate docker`](https://github.com/ampatspell/tiny/blob/main/cli/README.md#generate-docker) to deploy it.
