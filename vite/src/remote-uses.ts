// Which of the app's routes use each remote function, as the build finds them: it loads every module, where dev loads
// only those something asked for.
import path from 'node:path';
import { parseAst, type Rolldown } from 'vite';
import { isRemoteFile } from './remotes.js';
import { run } from './utils.js';

/** The virtual modules through which the app's code is in the admin: what's imported by them is used there. */
const ADMIN_MODULES = ['\0virtual:tiny/resources', '\0virtual:tiny/dashboard'];

/** A route's page, layout or error page. */
const ROUTE_FILE = /^\+(page|layout|error)\b/;

/** Any of a module's exports: `import * as posts from './posts.remote'`. */
const ALL = '*';

/** A page or layout of the app's, not the admin's. */
export type Route = {
  /** As it's named: `/galleries/[permalink]`, or `/galleries (layout)`. */
  name: string;
  /** A path it's at, with anything for its parameters. */
  pathname: string;
};

/** Where a remote function is used. */
export type Uses = {
  /** The app's routes that do. */
  routes: Route[];
  /** Whether the admin does. */
  isInAdmin: boolean;
};

/** The route whose file `file` is, in the routes directory `routes`; `undefined` if it's none. */
const routeOf = (file: string, routes: string): Route | undefined => {
  const relative = path.relative(routes, file);
  const base = path.basename(relative);
  if (relative.startsWith('..') || path.isAbsolute(relative) || !ROUTE_FILE.test(base)) {
    return undefined;
  }
  const directory = path.dirname(relative).split(path.sep).join('/');
  // Without groups, `(nav)`
  const segments = directory.split('/').filter((segment) => segment !== '.' && !/^\(.+\)$/.test(segment));
  const name = `/${segments.join('/')}`;
  // Optional parameters left out, `[[lang]]`, others filled in
  const filled = segments
    .filter((segment) => !/^\[\[.+\]\]$/.test(segment))
    .map((each) => each.replace(/\[.+?\]/g, 'x'));
  return { name: base.startsWith('+page') ? name : `${name} (layout)`, pathname: `/${filled.join('/')}` };
};

/** Collects which remote functions each module of a build imports, then finds the routes that use them. */
export const createRemoteUses = () => {
  /** By remote module, the names imported from it, each with the modules that do. */
  const importers = new Map<string, Map<string, Set<string>>>();

  /** Forgets the last build's, as the next starts. */
  const clear = () => {
    importers.clear();
  };

  /** Adds the remote functions the module `info`, once compiled, imports or exports again. */
  const add = async (context: Rolldown.PluginContext, { id, code }: Rolldown.ModuleInfo) => {
    if (!code?.includes('remote') || id.startsWith('\0')) {
      return;
    }
    for (const statement of parseAst(code).body) {
      const isImport = statement.type === 'ImportDeclaration';
      const isExport = statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportAllDeclaration';
      if ((!isImport && !isExport) || !statement.source?.value.includes('remote')) {
        continue;
      }
      const resolved = await context.resolve(statement.source.value, id);
      if (!resolved || !isRemoteFile(resolved.id)) {
        continue;
      }
      const specifiers = statement.type === 'ExportAllDeclaration' ? [] : statement.specifiers;
      const names = specifiers.map((specifier) => {
        const imported = run(() => {
          if (specifier.type === 'ImportSpecifier') {
            return specifier.imported;
          }
          return specifier.type === 'ExportSpecifier' ? specifier.local : undefined;
        });
        return imported?.type === 'Identifier' ? imported.name : ALL;
      });
      const [file] = resolved.id.split('?');
      const byName = importers.get(file) ?? new Map<string, Set<string>>();
      importers.set(file, byName);
      for (const name of statement.type === 'ExportAllDeclaration' ? [ALL] : names) {
        byName.set(name, (byName.get(name) ?? new Set()).add(id));
      }
    }
  };

  /**
   * Where the remote function `name` of the module `file` is used, following what imports it up to the routes in
   * `routes`. A module that imports it and another thing is one: a page that only uses the other thing counts too.
   */
  const find = (context: Rolldown.PluginContext, routes: string, file: string, name: string): Uses => {
    const byName = importers.get(file);
    const found = new Map<string, Route>();
    const seen = new Set<string>();
    let isInAdmin = false;
    const visit = (id: string) => {
      const [module] = id.split('?');
      // A remote module's use of another is the server's, such as to refresh it: not its own pages'
      if (seen.has(id) || isRemoteFile(module)) {
        return;
      }
      seen.add(id);
      if (ADMIN_MODULES.includes(id)) {
        isInAdmin = true;
        return;
      }
      const route = routeOf(module, routes);
      if (route && /^\/_admin(\/|$)/.test(route.pathname)) {
        isInAdmin = true;
      } else if (route) {
        found.set(route.name, route);
      }
      const info = context.getModuleInfo(id);
      for (const importer of [...(info?.importers ?? []), ...(info?.dynamicImporters ?? [])]) {
        visit(importer);
      }
    };
    for (const id of [...(byName?.get(name) ?? []), ...(byName?.get(ALL) ?? [])]) {
      visit(id);
    }
    return { routes: [...found.values()], isInAdmin };
  };

  return { clear, add, find };
};
