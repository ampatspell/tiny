<script lang="ts">
  type Description = {
    value: string | undefined;
    placeholder: string | undefined;
  };

  let {
    label,
    description: _description,
  }: {
    /** The row's first line. */
    label: string;
    /** The row's second line, or its value and what shows, faded, when that is blank. */
    description?: string | { value: string | undefined; placeholder: string | undefined };
  } = $props();

  let description = $derived.by<Description>(() => {
    if (typeof _description === 'object') {
      return _description;
    } else {
      return {
        value: _description,
        placeholder: undefined,
      };
    }
  });
</script>

<div class="label">
  <div class="value">{label}</div>
  <div class={['description', { blank: !description.value }]}>{description.value || description.placeholder}</div>
</div>

<style lang="scss">
  .label {
    flex: 1;
    display: flex;
    flex-direction: column;
    font-size: var(--tiny-font-size-small);
    gap: 1px;
    min-width: 0;
    > .value {
      font-weight: 700;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    > .description {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      &.blank {
        opacity: 0.5;
      }
    }
  }
</style>
