const load = async () => {
  const [prettier, markdown] = await Promise.all([import('prettier/standalone'), import('prettier/plugins/markdown')]);

  const format = (source: string) => {
    return prettier.format(source, { parser: 'markdown', plugins: [markdown] });
  };

  return { format };
};

let loading: ReturnType<typeof load> | undefined;

/**
 * Formats markdown with Prettier: headings, lists, emphasis and spacing, as Prettier writes them. Tags such as
 * `<Goose name="Zeeba" />` are Prettier's raw HTML, so they stay as written. Prettier loads on first use: in the browser,
 * in a chunk of its own.
 */
export const formatMarkdown = async (source: string) => {
  loading ??= load();
  const { format } = await loading;
  return format(source);
};
