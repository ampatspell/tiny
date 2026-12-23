<script lang="ts">
  import { resolve } from '$app/paths';
  import Tree from '@ampatspell/tiny/markdown/tree.svelte';
  import admin from '#lib/landing/admin.png';
  import Feature from '#lib/landing/feature.svelte';
  import form from '#lib/landing/form.png';
  import { getLanding } from '#lib/landing/landing.remote.js';

  let code = $derived(await getLanding());

  const features = [
    {
      title: 'Admin',
      description: 'Lists, forms and uploads for your content, at /_admin.',
      doc: 'resources',
    },
    {
      title: 'Database',
      description: 'SQLite, with typed queries by Kysely, and migrations.',
      doc: 'tiny-server',
    },
    {
      title: 'Users and roles',
      description: 'Sign-in with email and password, and who may see what.',
      doc: 'access',
    },
    {
      title: 'Files',
      description: 'Uploads, with thumbnails of each image in the sizes you need.',
      doc: 'files',
    },
    {
      title: 'Emails',
      description: 'Written as Svelte components, and previewed in the admin.',
      doc: 'emails',
    },
    {
      title: 'Command line',
      description: 'Generators for resources and pages, migrations, types and backups.',
      doc: 'tiny-cli',
    },
  ];
</script>

<svelte:head>
  <title>tiny: a small backend that lives inside a SvelteKit app</title>
  <meta
    name="description"
    content="Add one Vite plugin to a SvelteKit app, and it gets an admin, a SQLite database, sign-in and file uploads"
  />
</svelte:head>

{#if code}
  <main class="landing">
    <section class="intro">
      <h1>A small backend that lives inside your SvelteKit app</h1>
      <p>
        Add one Vite plugin, and your app gets an admin, a SQLite database, sign-in and file uploads. It's one app to
        run and deploy, and none of the admin's code is copied into yours.
      </p>
      <div class="links">
        <a class="link primary" href={resolve('/(site)/docs/[name=doc]', { name: 'getting-started' })}>Get started</a>
        <a class="link" href={resolve('/(site)/docs')}>Read the docs</a>
      </div>
      <Tree tree={code.install} />
    </section>

    <img
      class="screenshot"
      src={admin}
      width="1100"
      height="440"
      alt="The admin: a list of posts, and the form of the one that's open, with its title, date and body"
    />

    <section class="section">
      <h2>Say what you edit, and get the form</h2>
      <p>A resource's fields are a few lines of TypeScript, checked against the table they're stored in.</p>
      <div class="split">
        <div class="code"><Tree tree={code.fields} /></div>
        <img class="form" src={form} width="280" height="373" alt="The form for a new post, made of those fields" />
      </div>
    </section>

    <section class="section">
      <h2>Your pages are still yours</h2>
      <p>Read the database in a remote function, and render it in any page of your app.</p>
      <div class="split even">
        <div class="code"><Tree tree={code.query} /></div>
        <div class="code"><Tree tree={code.page} /></div>
      </div>
    </section>

    <section class="section">
      <h2>What's in it</h2>
      <div class="features">
        {#each features as feature (feature.title)}
          <Feature {...feature} />
        {/each}
      </div>
    </section>
  </main>
{/if}

<style lang="scss">
  .landing {
    width: 100%;
    max-width: 1140px;
    margin: 0 auto;
    padding: 70px 20px 100px;
    display: flex;
    flex-direction: column;
    gap: 70px;
    > .intro {
      display: flex;
      flex-direction: column;
      gap: 20px;
      > h1 {
        max-width: 720px;
        font-size: 36px;
        line-height: 1.15;
      }
      > p {
        max-width: 720px;
        font-size: 18px;
        line-height: 1.4;
      }
      > .links {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        gap: 10px;
        > .link {
          padding: 8px 14px;
          border: 1px solid var(--tiny-border-color-1);
          border-radius: 3px;
          font-weight: 700;
          text-decoration: none;
          &:hover {
            border-color: var(--tiny-focus-border-color);
          }
          &.primary {
            background: var(--tiny-color);
            border-color: transparent;
            color: var(--tiny-white-color);
          }
        }
      }
    }
    > .screenshot {
      width: 100%;
      height: auto;
      border: 1px solid var(--tiny-border-color-1);
      border-radius: 6px;
    }
    > .section {
      display: flex;
      flex-direction: column;
      gap: 15px;
      > h2 {
        font-size: 22px;
      }
      > .split {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: start;
        gap: 20px;
        &.even {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        > .form {
          border: 1px solid var(--tiny-border-color-1);
          border-radius: 6px;
        }
      }
      > .features {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 15px;
      }
    }
  }

  // CSS's, as in the docs' layout
  @media (max-width: 720px) {
    .landing {
      padding: 40px 20px 60px;
      gap: 50px;
      > .intro > h1 {
        font-size: 28px;
      }
      // Its left part, large enough to read
      > .screenshot {
        aspect-ratio: 5 / 4;
        object-fit: cover;
        object-position: left top;
      }
      > .section > .split,
      > .section > .split.even {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  }
</style>
