// Tiny's repository on GitHub, where the scaffolds come from: the playground's files.
export const REPOSITORY = 'ampatspell/tiny';
const BRANCH = 'main';
/** The app the scaffolds' files are in, in the repository. */
const APP = 'playground';
const HEADERS = { 'user-agent': 'tiny-cli' };

// raw.githubusercontent.com caches a branch's files for 5 minutes, ignoring the query string, so files are loaded by the
// branch's commit, resolved once per run: fresh after a push, and the same commit for every file.
let ref: Promise<string> | undefined;

/** The branch's latest commit, or the branch itself if the API can't say (it allows 60 requests an hour). */
const resolveRef = () => {
  ref ??= (async () => {
    try {
      const response = await fetch(`https://api.github.com/repos/${REPOSITORY}/commits/${BRANCH}`, {
        headers: { ...HEADERS, accept: 'application/vnd.github.sha' },
      });
      if (response.ok) {
        const sha = (await response.text()).trim();
        if (/^[0-9a-f]{40}$/.test(sha)) {
          return sha;
        }
      }
    } catch {
      // Falls back to the branch.
    }
    return BRANCH;
  })();
  return ref;
};

/** The playground's file at `file` (relative to the playground), as text. */
export const loadFile = async (file: string) => {
  const url = `https://raw.githubusercontent.com/${REPOSITORY}/${await resolveRef()}/${APP}/${file}`;
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) {
    throw new Error(`Couldn't load ${APP}/${file} from ${REPOSITORY}: ${response.status} ${response.statusText}`);
  }
  return await response.text();
};
