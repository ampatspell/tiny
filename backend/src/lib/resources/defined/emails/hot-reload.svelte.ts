import { refreshAll } from '$app/navigation';

/**
 * In dev, refreshes the page's queries when tiny's Vite plugin says the server's modules changed under them:
 * `tiny:emails` for the app's emails, which are only loaded on the server, so Vite's own updates never reach the browser.
 */
export const useHotReload = () => {
  $effect(() => {
    const hot = import.meta.hot;
    if (!hot) {
      return;
    }
    const onChange = () => {
      void refreshAll();
    };
    hot.on('tiny:emails', onChange);
    return () => {
      hot.off('tiny:emails', onChange);
    };
  });
};
