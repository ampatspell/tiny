<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import { files } from '@ampatspell/tiny/files.svelte';
  import { isTruthy, sortedBy } from '@ampatspell/tiny/utils/array';
  import { get__Name__Photos } from '#tiny/resources/__name__/__name__.remote.js';

  let rows = $derived(await get__Name__Photos());

  let items = $derived.by(() => {
    return rows.map(({ id, date, caption, file }) => {
      let url = files.asRemote(file)?.variant.named('2048x2048')?.url;
      let formatted = Temporal.PlainDate.from(date).toLocaleString();
      return { id, url, caption, date: formatted };
    });
  });

  // Wider than tall: each photo fills the window, its date and caption beside it
  let landscape = new MediaQuery('orientation: landscape');

  let blocks = $state<HTMLElement[]>([]);

  // The block most of which is in the window
  let getCurrent = () => {
    let wy = window.scrollY;
    let wh = window.innerHeight;

    let visible = blocks
      .map((el) => {
        let rect = el.getBoundingClientRect();
        let ry = rect.y + wy;
        let rh = rect.height;
        if (ry + rh > wy && ry < wy + wh) {
          let top = Math.max(ry, wy);
          let bottom = Math.min(ry + rh, wy + wh);
          return { el, fraction: (bottom - top) / rh };
        }
      })
      .filter(isTruthy);

    let sorted = sortedBy(visible, {
      value: (rec) => rec.fraction,
      direction: 'desc',
    });

    return sorted[0]?.el;
  };

  let scrollIntoView = (e: Event, cb: (current: HTMLElement) => Element | null) => {
    let current = getCurrent();
    if (!current) {
      return;
    }
    e.preventDefault();
    let next = cb(current);
    if (next instanceof HTMLElement) {
      next.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  let onkeydown = (e: KeyboardEvent) => {
    if (e.metaKey || e.altKey || e.ctrlKey) {
      return;
    }
    if (e.key === 'ArrowUp') {
      scrollIntoView(e, (current) => current.previousElementSibling);
    } else if (e.key === 'ArrowDown') {
      scrollIntoView(e, (current) => current.nextElementSibling);
    }
  };
</script>

<svelte:window {onkeydown} />

<svelte:head>
  <title>__Name__</title>
</svelte:head>

{#snippet main()}
  <div class="main">
    <div class="title">__Name__</div>
  </div>
{/snippet}

<div class="page" class:landscape={landscape.current} class:portrait={!landscape.current}>
  {@render main()}
  <div class="blocks">
    {#each items as item, i (item.id)}
      <div class="block" bind:this={blocks[i]}>
        <div class="content">
          <div class="description">
            {#if i === 0}
              {@render main()}
            {/if}
            <div class="footer">
              {item.date}
              {item.caption}
            </div>
          </div>
          <div class="details">
            {#if item.url}
              <img loading="lazy" draggable="false" alt={item.caption || item.date} src={item.url} />
            {/if}
          </div>
        </div>
      </div>
    {/each}
  </div>
</div>

<style lang="scss">
  .page {
    display: flex;
    flex-direction: column;
    .title {
      font-size: var(--tiny-font-size);
      font-weight: 700;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      object-position: var(--position);
    }
    > .blocks {
      > .block {
        font-size: var(--tiny-font-size-small);
      }
    }
    &.landscape {
      > .main {
        display: none;
      }
      > .blocks {
        display: flex;
        flex-direction: column;
        > .block {
          display: flex;
          flex-direction: column;
          justify-content: center;
          height: 100vh;
          > .content {
            max-height: 100%;
            padding: 50px;
            display: flex;
            flex-direction: row;
            > .description {
              display: flex;
              flex-direction: column;
              justify-content: flex-end;
              width: 300px;
              > .main {
                flex: 1;
              }
            }
            > .details {
              flex: 1;
              height: 100%;
              --position: right;
            }
          }
        }
      }
    }
    &.portrait {
      > .main {
        padding: 25px;
      }
      > .blocks {
        display: flex;
        flex-direction: column;
        gap: 50px;
        > .block {
          display: flex;
          flex-direction: column;
          > .content {
            display: flex;
            flex-direction: column-reverse;
            gap: 20px;
            > .description {
              padding: 0 20px;
              > .main {
                display: none;
              }
            }
            > .details {
              max-height: calc(100vh - 60px);
              --position: center;
            }
          }
        }
      }
    }
  }
</style>
