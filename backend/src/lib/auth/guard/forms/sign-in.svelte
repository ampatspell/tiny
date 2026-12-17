<script lang="ts">
  import { canSignUp } from '#lib/auth/auth.remote.js';
  import Form from './form.svelte';
  import { useSignIn } from './model.svelte';

  let { onSignUp }: { onSignUp: () => void } = $props();

  let model = useSignIn();

  let isSignUpOpen = $derived(await canSignUp());
  let secondary = $derived.by(() => {
    if (isSignUpOpen) {
      return {
        label: "Don't have an account yet?",
        onClick: () => onSignUp(),
      };
    }
  });
</script>

<Form {model} title="Sign in" {secondary} />
