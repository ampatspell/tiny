<script module lang="ts">
  // The first button is Cancel, if there is one: the safe choice for Enter
  const focus = (element: HTMLElement) => {
    buttonsIn(element)[0]?.focus({ preventScroll: true });
  };

  export { confirmation };
</script>

<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import Card from '#lib/card.svelte';
  import Actions from '#lib/form/actions.svelte';
  import Content from '#lib/form/content/content.svelte';
  import Label from '#lib/form/content/label.svelte';
  import Row from '#lib/form/content/row.svelte';
  import Form from '#lib/form/form.svelte';
  import Header from '#lib/form/header.svelte';
  import { buttonsIn, takeFocus } from '#lib/utils/focus.js';
  import type { ConfirmOptions } from '../../confirm.ts';
</script>

{#snippet confirmation({ request, resolve }: { request: ConfirmOptions; resolve: (ok: boolean) => void })}
  <div role="dialog" aria-label={request.title} tabindex="-1" {@attach takeFocus(focus)}>
    <Card width="fit">
      <Form>
        <Header title={request.title} />
        {#if request.description}
          <Content>
            <Row>
              <Label value={request.description} />
            </Row>
          </Content>
        {/if}
        <Actions>
          {#if request.cancel !== false}
            <Button variant="light" label={request.cancel ?? 'Cancel'} onClick={() => resolve(false)} />
          {/if}
          <Button label={request.confirm} onClick={() => resolve(true)} />
        </Actions>
      </Form>
    </Card>
  </div>
{/snippet}
