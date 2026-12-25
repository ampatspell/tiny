---
title: "tiny: a small backend that lives inside a SvelteKit app"
description: "Add one Vite plugin to a SvelteKit app, and it gets an admin, a SQLite database, sign-in and file uploads"
---

<Section>

# A small backend that lives inside your SvelteKit app

Add one Vite plugin, and your app gets an admin, a SQLite database, sign-in and file uploads. It's one app to run and
deploy, and none of the admin's code is copied into yours.

<Button doc="getting-started">Get started</Button>

```sh
npx sv@latest create my-app --template minimal --types ts --add eslint prettier --install npm
cd my-app
npm install @ampatspell/tiny
npx tiny generate bootstrap --overwrite
npx tiny generate message --overwrite
npm run dev
```

</Section>

<Section>

<Screenshot name="admin" alt="The admin: a list of posts, and the form of the one that's open, with its title, date and body" />

</Section>

<Section>

## Say what you edit, and get the form

A resource's fields are a few lines of TypeScript, checked against the table they're stored in.

<Split>

```ts
readonly fields = this.define(({ string, date }) => ({
  title: string('title', {
    autofocus: this.isNew,
    validator: notBlank,
  }),
  date: date('date', { validator: notBlank }),
  body: string('body', {
    type: 'textarea',
    format: 'markdown',
    rows: 12,
  }),
}));
```

<Screenshot name="form" alt="The form for a new post, made of those fields" />

</Split>

</Section>

<Section>

## Your pages are still yours

Read the database in a remote function, and render it in any page of your app.

<Split even>

```ts
export const getPublicPosts = query(async () => {
  return await getDatabase()
    .selectFrom('posts')
    .selectAll()
    .orderBy('date', 'desc')
    .execute();
});
```

```svelte
<script lang="ts">
  let posts = $derived(await getPublicPosts());
</script>

{#each posts as post (post.id)}
  <h2>{post.title}</h2>
  <Markdown source={post.body} />
{/each}
```

</Split>

</Section>

<Section>

## What's in it

<Features>

<Feature title="Admin" doc="resources">Lists, forms and uploads for your content, at /_admin.</Feature>

<Feature title="Database" doc="tiny-server">SQLite, with typed queries by Kysely, and migrations.</Feature>

<Feature title="Users and roles" doc="access">Sign-in with email and password, and who may see what.</Feature>

<Feature title="Files" doc="files">Uploads, with thumbnails of each image in the sizes you need.</Feature>

<Feature title="Emails" doc="emails">Written as Svelte components, and previewed in the admin.</Feature>

<Feature title="Command line" doc="tiny-cli">Generators for resources and pages, migrations, types and backups.</Feature>

</Features>

</Section>
