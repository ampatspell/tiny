// Tiny's repository on GitHub, where the scaffolds come from: the playground's files.
import { execFileSync } from 'node:child_process';

export const REPOSITORY = 'ampatspell/tiny-2';
const BRANCH = 'main';
/** The app the scaffolds' files are in, in the repository. */
const APP = 'playground';

/** A GitHub token, if there is one: `GITHUB_TOKEN`, `GH_TOKEN` or the GitHub CLI's. The repository is private. */
const githubToken = () => {
  const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  if (token) {
    return token;
  }
  try {
    return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return undefined;
  }
};

/** The playground's file at `file` (relative to the playground), as text. */
export const loadFile = async (file: string) => {
  const url = `https://api.github.com/repos/${REPOSITORY}/contents/${APP}/${file}?ref=${BRANCH}`;
  const headers: Record<string, string> = {
    accept: 'application/vnd.github.raw+json',
    'user-agent': 'tiny-cli',
  };
  const token = githubToken();
  if (token) {
    headers.authorization = `Bearer ${token}`;
  }
  const response = await fetch(url, { headers });
  if (!response.ok) {
    const hint = token ? '' : ' (set GITHUB_TOKEN or sign in with `gh auth login`)';
    throw new Error(
      `Couldn't load ${APP}/${file} from ${REPOSITORY}: ${response.status} ${response.statusText}${hint}`,
    );
  }
  return await response.text();
};
