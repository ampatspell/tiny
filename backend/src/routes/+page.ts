import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

// Standalone only: the backend lives under `/_admin`
export const load = () => {
  redirect(307, resolve('/_admin/(nav)'));
};
