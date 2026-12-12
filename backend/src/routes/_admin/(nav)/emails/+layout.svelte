<script lang="ts">
  import { getEmails } from '#lib/email-preview/email-preview.remote.js';
  import Header from '#lib/header/header.svelte';
  import Title from '#lib/header/title.svelte';
  import Item from '#lib/list/item/item.svelte';
  import Label from '#lib/list/item/label.svelte';
  import List from '#lib/list/list.svelte';
  import SplitView from '#lib/split-view.svelte';
  import type { QueryResponse } from '#lib/utils/utils.js';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();

  type ListedEmail = QueryResponse<typeof getEmails>[number];

  // What the email is for, or `App`; one of tiny's the app doesn't have, faded, as off
  const describe = (email: ListedEmail) => {
    if (email.isDefined) {
      return email.feature ?? 'App';
    }
    return { value: undefined, placeholder: `${email.feature}: off` };
  };
</script>

<SplitView>
  {#snippet sidebar()}
    <List route={resolve('/_admin/(nav)/emails')}>
      {#snippet header()}
        <Header>
          <Title label="Emails" />
        </Header>
      {/snippet}
      {#each await getEmails() as email (email.name)}
        <Item
          route={resolve('/_admin/(nav)/emails/[name]', { name: email.name })}
          isCurrent={page.params.name === email.name}
        >
          <Label label={email.name} description={describe(email)} />
        </Item>
      {/each}
    </List>
  {/snippet}
  {@render children()}
</SplitView>
