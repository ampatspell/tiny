import { prerender } from '$app/server';
import { parseMarkdown } from '#lib/server/markdown.js';

const INSTALL = `
npx sv@latest create my-app --template minimal --types ts --add eslint prettier --install npm
cd my-app
npm install @ampatspell/tiny
npx tiny generate bootstrap --overwrite
npx tiny generate message --overwrite
npm run dev
`;

// As in the getting started guide, whose app the screenshots are of
const FIELDS = `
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
`;

const QUERY = `
export const getPublicPosts = query(async () => {
  return await getDatabase()
    .selectFrom('posts')
    .selectAll()
    .orderBy('date', 'desc')
    .execute();
});
`;

const PAGE = `
<script lang="ts">
  let posts = $derived(await getPublicPosts());
</script>

{#each posts as post (post.id)}
  <h2>{post.title}</h2>
  <Markdown source={post.body} />
{/each}
`;

const parseCode = (language: string, code: string) => {
  return parseMarkdown(`\`\`\`${language}\n${code.trim()}\n\`\`\``);
};

/** The landing page's code, highlighted: a tree each, for `markdown/tree.svelte`. Public. Parsed as the site is built. */
export const getLanding = prerender(async () => {
  const [install, fields, query, page] = await Promise.all([
    parseCode('sh', INSTALL),
    parseCode('ts', FIELDS),
    parseCode('ts', QUERY),
    parseCode('svelte', PAGE),
  ]);
  return { install, fields, query, page };
});
