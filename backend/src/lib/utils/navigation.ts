import { beforeNavigate, goto, type BeforeNavigate } from '$app/navigation';
import { useConfirm } from '../confirm.ts';
import { options, type OptionsInput } from './options.svelte.ts';

export const useNavigationConfirmation = (
  _opts: OptionsInput<{
    isDirty: boolean;
    isDestroyed: boolean;
  }>,
) => {
  const opts = options(_opts);
  const confirm = useConfirm();

  let confirmed = false;

  const confirmNavigation = async (navigation: BeforeNavigate) => {
    confirmed = await confirm({
      title: 'Do you want to discard the changes you made?',
      confirm: 'Discard',
    });

    if (confirmed && navigation.to) {
      try {
        // eslint-disable-next-line svelte/no-navigation-without-resolve
        await goto(navigation.to.url);
      } finally {
        confirmed = false;
      }
    }
  };

  beforeNavigate((navigation) => {
    const isDirty = opts.isDirty && !opts.isDestroyed;
    const isForm = navigation.type === 'form';
    const isSame = navigation.from?.url.toString() === navigation.to?.url.toString();
    if (!confirmed && isDirty && !isForm && !isSame) {
      navigation.cancel();
      // Closing or reloading the tab: cancelling shows the browser's own prompt, and there is nowhere to go to
      if (navigation.type !== 'leave') {
        confirmNavigation(navigation);
      }
    }
  });
};
