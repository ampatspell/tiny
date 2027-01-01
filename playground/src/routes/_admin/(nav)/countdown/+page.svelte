<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { useBusy } from '@ampatspell/tiny/busy.svelte';
  import Button from '@ampatspell/tiny/button/button.svelte';
  import { createFields } from '@ampatspell/tiny/fields/index.svelte';
  import { valibot } from '@ampatspell/tiny/fields/models/validator.svelte';
  import Actions from '@ampatspell/tiny/form/actions.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import Rejection from '@ampatspell/tiny/form/content/rejection.svelte';
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Page from '@ampatspell/tiny/page/page.svelte';
  import * as v from 'valibot';
  import { startCountdown } from './countdown.remote';

  // Starts the `countdown` job of `src/tiny/jobs.ts`, then shows it in the admin's jobs, where it counts

  let busy = useBusy();

  let validator = valibot({ isRequired: true, schema: v.pipe(v.number(), v.minValue(1, 'Has to be at least 1')) });

  let fields = createFields({ data: { seconds: 30 } }, ({ number }) => ({
    seconds: number('seconds', { validator }),
  }));

  let onSubmit = async () => {
    if (busy.isBusy || !fields.touch()) {
      return;
    }
    await busy.with(() => {
      return fields.attempt(async () => {
        let { id } = await startCountdown(fields.serialized.all);
        await goto(resolve('/_admin/(nav)/[resource]/[id]', { resource: 'jobs', id }));
      });
    });
  };
</script>

<Page label="Countdown">
  <Form {onSubmit}>
    <Rejection model={fields} />
    <Content>
      <Fields field={fields.record.seconds} />
    </Content>
    <Actions>
      <Button type="submit" label="Start" isDisabled={busy.isBusy} />
    </Actions>
  </Form>
</Page>
