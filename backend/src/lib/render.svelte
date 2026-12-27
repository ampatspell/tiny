<script lang="ts" module>
  import type { Component, ComponentProps } from 'svelte';
  import type { Any } from './utils/utils';
  import { options, type OptionsInput } from './utils/options';

  export class Renderable<C extends Component<Any> = Component<Any>> {
    readonly component: C;
    readonly props: Readonly<ComponentProps<C>>;

    constructor(opts: { component: C; props: OptionsInput<ComponentProps<C>> }) {
      this.component = opts.component;
      this.props = options(opts.props);
    }
  }

  export const createRenderable = <C extends Component<Any> = Component<Any>>(
    ...args: ConstructorParameters<typeof Renderable<C>>
  ) => new Renderable(...args);
</script>

<script lang="ts" generics="R extends Renderable">
  let { renderable }: { renderable: R } = $props();

  let Declared = $derived(renderable.component);
  let declared = $derived(renderable.props);
</script>

<Declared {...declared} />
