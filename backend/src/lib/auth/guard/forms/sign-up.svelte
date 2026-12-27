<script lang="ts">
  import Form from './form.svelte';
  import { createSignUp } from './model.svelte';

  let { onSignIn }: { onSignIn: () => void } = $props();

  let model = createSignUp();

  let secondary = {
    label: '← Back',
    onClick: () => onSignIn(),
  };
</script>

<Form {model} title="Sign up" {secondary} />
