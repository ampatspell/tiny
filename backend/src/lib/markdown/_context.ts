import { createContext } from 'svelte';

// The variant the tree renders in, set by `tree.svelte` for its nodes: a function, as its tree can change
const [get, set] = createContext<() => Tiny.MarkdownVariant>();

export { get as getVariant, set as setVariant };
