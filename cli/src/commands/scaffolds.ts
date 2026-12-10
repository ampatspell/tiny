import { log, outro, spinner } from '@clack/prompts';
import { execFileSync } from 'node:child_process';

/** Where the scaffolds are listed: the playground's `scaffold.json` in tiny's repository. */
const REPOSITORY = 'ampatspell/tiny-2';
const BRANCH = 'main';
const FILE = 'playground/scaffold.json';

/** One section an app can scaffold, as `scaffold.json` lists it. */
interface Scaffold {
  /** The resource's kind: `single` or `list`. */
  kind: 'single' | 'list';
  /** Its files, by what they are, relative to the app. */
  files: Record<string, string[]>;
  /** What it adds to `src/tiny/resources.ts`. */
  register: { icon: string };
  /** The thumbnails it uses, which the app's `thumbnails.ts` must define. */
  thumbnails: string[];
}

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

/** Loads `scaffold.json` from GitHub. */
const loadScaffolds = async (): Promise<Record<string, Scaffold>> => {
  const url = `https://api.github.com/repos/${REPOSITORY}/contents/${FILE}?ref=${BRANCH}`;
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
    throw new Error(`Couldn't load ${FILE} from ${REPOSITORY}: ${response.status} ${response.statusText}${hint}`);
  }
  return (await response.json()) as Record<string, Scaffold>;
};

/** Describes one scaffold: its kind, files and the thumbnails it needs. */
const describe = (name: string, { kind, files, thumbnails }: Scaffold) => {
  const lines = [`${name} (${kind})`];
  for (const [group, paths] of Object.entries(files)) {
    for (const file of paths) {
      lines.push(`  ${group}: ${file}`);
    }
  }
  if (thumbnails.length > 0) {
    lines.push(`  thumbnails: ${thumbnails.join(', ')}`);
  }
  return lines.join('\n');
};

/** Lists the sections an app can scaffold, as tiny's repository on GitHub has them. */
export async function scaffolds() {
  const progress = spinner();
  progress.start(`Loading ${FILE} from ${REPOSITORY}`);
  let list: Record<string, Scaffold>;
  try {
    list = await loadScaffolds();
  } catch (error) {
    progress.error('Failed');
    throw error;
  }
  progress.stop(`Loaded ${FILE} from ${REPOSITORY}`);

  for (const [name, scaffold] of Object.entries(list)) {
    log.message(describe(name, scaffold));
  }
  outro(`${Object.keys(list).length} scaffolds`);
}
