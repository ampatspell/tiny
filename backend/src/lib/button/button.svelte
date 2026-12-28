<script lang="ts" module>
  /** @internal */
  export type ButtonType = 'button' | 'submit';
  /** How a button looks: filled, outlined, or as a link in text. */
  export type ButtonVariant = 'regular' | 'light' | 'link';
  /** How big a button is. */
  export type ButtonSize = 'regular' | 'small';

  class ButtonContext extends Model {
    label = $state(false);
    icon = $state(false);
  }

  const createButtonContext = () => {
    return new ButtonContext();
  };

  const [get, set] = createContext<ButtonContext>();

  /** @internal */
  export const getButtonContext = get;

  /** @internal */
  export const setButtonContext = set;

  /** What every button takes. */
  export type BaseButtonProps = {
    /** Whether it can't be pressed. */
    isDisabled?: boolean;
    /** Whether what it does is running: it can't be pressed. It's also busy while the page around it is. */
    isBusy?: boolean;
    /** Its text; with `children`, such as an icon, its name for screen readers. */
    label?: string;
    /** What it shows in place of its text, such as an icon. */
    children?: Snippet;
    /** @default 'regular' */
    variant?: ButtonVariant;
    /** @default 'regular' */
    size?: ButtonSize;
  };

  /** What a button takes, by its `type`: one that calls `onClick`, one that submits its form, or a link. */
  export type ButtonProps = BaseButtonProps &
    (
      | {
          type?: 'button' | undefined;
          /** Called when it's pressed. */
          onClick: (e: MouseEvent) => void;
          /** Whether what it opens is open, if it opens something, such as a sidebar. */
          isExpanded?: boolean;
        }
      | {
          type: 'submit';
        }
      | {
          type: 'link';
          /** The path it goes to. */
          route: ResolvedPathname | undefined;
          /** Whether it opens in a new tab. @default false */
          isNewTab?: boolean;
        }
    );
</script>

<script lang="ts">
  import type { ResolvedPathname } from '$app/types';
  import { createContext, type Snippet } from 'svelte';
  import Label from './label.svelte';
  import { useBusy } from '../busy.svelte.ts';
  import { Model } from '../utils/models.ts';

  let props: ButtonProps = $props();

  let busy = useBusy();
  let label = $derived(props.label);
  let children = $derived(props.children);
  let isBusy = $derived((props.isBusy ?? false) || busy.isBusy);
  let isDisabled = $derived(props.isDisabled ?? false);
  let isBusyOrDisabled = $derived(isBusy || isDisabled);
  let name = $derived(children ? label : undefined);
  let variant = $derived(props.variant ?? 'regular');
  let size = $derived(props.size ?? 'regular');
  let type = $derived<'button' | 'submit'>(props.type === 'submit' ? 'submit' : 'button');
  let isExpanded = $derived('isExpanded' in props ? props.isExpanded : undefined);
  let href = $derived(props.type === 'link' ? (props.route ?? '#') : '#');
  let target = $derived(props.type === 'link' && props.isNewTab ? '_blank' : undefined);

  let context = setButtonContext(createButtonContext());
  let element = $state<HTMLButtonElement | HTMLAnchorElement>();

  let onclick = (e: MouseEvent) => {
    if (props.type === 'button' || props.type === undefined) {
      props.onClick?.(e);
    }
  };

  export { element };

  let classes = $derived([
    'button',
    `variant-${variant}`,
    `size-${size}`,
    context.label && 'has-label',
    isDisabled && 'disabled',
    isBusy && 'busy',
  ]);
</script>

{#snippet content()}
  {#if children}
    {@render children()}
  {:else}
    <Label {label} />
  {/if}
{/snippet}

{#if !props.type || props.type === 'button' || props.type === 'submit'}
  <button
    class={classes}
    disabled={isBusyOrDisabled}
    {type}
    aria-label={name}
    aria-expanded={isExpanded}
    {onclick}
    bind:this={element}
  >
    {@render content()}
  </button>
{:else if props.type === 'link'}
  <!-- Disabled, it has no `href`, so that the keyboard can't reach it, and needs the `role` to still be a link -->
  <!-- eslint-disable svelte/no-navigation-without-resolve -->
  <a
    href={isDisabled ? undefined : href}
    {target}
    class={classes}
    role={isDisabled ? 'link' : undefined}
    aria-label={name}
    aria-disabled={isDisabled ? 'true' : undefined}
    bind:this={element}
  >
    {@render content()}
  </a>
{/if}

<style lang="scss">
  .button {
    --font-weight: 700;
    --color: var(--tiny-color);
    --hover-text-decoration: none;
    --hover-cursor: default;

    --padding: 5px;
    &.has-label {
      --padding: 4px 8px;
    }

    &.size-regular {
      --font-size: var(--tiny-font-size);
    }
    &.size-small {
      --font-weight: 500;
      --font-size: var(--tiny-font-size-small);
    }

    &.variant-regular {
      --background: var(--tiny-button-background-color);
      --color: var(--tiny-button-color);
      --outline: transparent;
      /* Apart from the background */
      &:focus-visible {
        --outline: var(--tiny-focus-border-color);
        outline-offset: 1px;
      }
    }
    &.variant-light {
      /* The page's or a popup's */
      --background: transparent;
      --outline: var(--tiny-border-color);
      &:focus-visible {
        --outline: var(--tiny-focus-border-color);
      }
    }
    &.variant-link {
      --background: transparent;
      --outline: transparent;
      --font-weight: 500;
      --hover-text-decoration: underline;
      --hover-cursor: pointer;
      --padding: 0;
      &:focus-visible {
        --outline: var(--tiny-focus-border-color);
        outline-offset: 2px;
      }
    }

    outline: none;
    background: var(--background);
    color: var(--color);
    font-family: var(--tiny-font-family);
    font-size: var(--font-size);
    text-decoration: none;
    outline: 1px solid var(--outline);
    outline-offset: -1px;
    width: 100%;
    font-weight: var(--font-weight);
    line-height: 1;
    padding: var(--padding);
    border-radius: 3px;
    user-select: none;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    max-width: max-content;
    white-space: nowrap;
    gap: 8px;
    transition:
      0.15s ease-in-out opacity,
      0.1s ease-in-out background-color;
    &:hover {
      text-decoration: var(--hover-text-decoration);
      cursor: var(--hover-cursor);
    }
    &.busy {
      pointer-events: none;
    }
    &.disabled {
      opacity: 0.25;
      pointer-events: none;
    }
  }
</style>
