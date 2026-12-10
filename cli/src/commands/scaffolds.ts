import { log, outro, spinner } from '@clack/prompts';
import { execFileSync } from 'node:child_process';
import * as v from 'valibot';

/** Where the scaffolds are listed: the playground's `scaffold.json` in tiny's repository. */
const REPOSITORY = 'ampatspell/tiny-2';
const BRANCH = 'main';
const FILE = 'playground/scaffold.json';

const PathsSchema = v.array(v.pipe(v.string(), v.nonEmpty()));

/** One section an app can scaffold, as `scaffold.json` lists it. */
const ScaffoldSchema = v.object({
  /** What it is, for people. */
  label: v.pipe(v.string(), v.nonEmpty()),
  /** The resource's kind. */
  kind: v.picklist(['single', 'list']),
  /** Its files, by what they are, relative to the app. */
  files: v.object({
    migrations: PathsSchema,
    resource: PathsSchema,
    routes: PathsSchema,
  }),
  /** What it adds to `src/tiny/resources.ts`. */
  register: v.object({
    icon: v.pipe(v.string(), v.nonEmpty()),
  }),
  /** The thumbnails it uses, which the app's `thumbnails.ts` must define. */
  thumbnails: v.array(v.string()),
});

/** `scaffold.json`: the scaffolds by name. */
const ScaffoldsSchema = v.record(v.string(), ScaffoldSchema);

type Scaffold = v.InferOutput<typeof ScaffoldSchema>;
type Scaffolds = v.InferOutput<typeof ScaffoldsSchema>;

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

/** Loads `scaffold.json` from GitHub, and validates it. */
const loadScaffolds = async (): Promise<Scaffolds> => {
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
  const result = v.safeParse(ScaffoldsSchema, await response.json());
  if (!result.success) {
    throw new Error(`${FILE} in ${REPOSITORY} isn't valid:\n${v.summarize(result.issues)}`);
  }
  return result.output;
};

/** Describes one scaffold: its label, name, kind, files and the thumbnails it needs. */
const describe = (name: string, { label, kind, files, thumbnails }: Scaffold) => {
  const lines = [label, `  name: ${name} (${kind})`];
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
  let list: Scaffolds;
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
