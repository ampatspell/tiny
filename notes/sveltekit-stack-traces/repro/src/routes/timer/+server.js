import { query } from 'some-package';

export const GET = async () => {
  await query();
  return new Response('ok');
};
