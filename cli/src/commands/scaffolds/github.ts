// Tiny's repository on GitHub, where the scaffolds come from: the playground's files.
export const REPOSITORY = 'ampatspell/tiny-2';
const BRANCH = 'main';
/** The app the scaffolds' files are in, in the repository. */
const APP = 'playground';

/** The playground's file at `file` (relative to the playground), as text. */
export const loadFile = async (file: string) => {
  const url = `https://raw.githubusercontent.com/${REPOSITORY}/${BRANCH}/${APP}/${file}`;
  const response = await fetch(url, { headers: { 'user-agent': 'tiny-cli' } });
  if (!response.ok) {
    throw new Error(`Couldn't load ${APP}/${file} from ${REPOSITORY}: ${response.status} ${response.statusText}`);
  }
  return await response.text();
};
