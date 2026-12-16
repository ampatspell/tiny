// Warns of what lets anyone call a remote function: one that doesn't assert who is signed in, and an assert that isn't
// waited for, in a remote function or in other server code, such as a wrapper one calls.
import { parseSync, type ESTree } from 'vite';

/** A remote module's file, as SvelteKit tells them: `posts.remote.ts`, or `remote.ts`. */
const REMOTE_FILE = /[/.]remote\.[jt]s$/;
/** Any other module of plain code. */
const SCRIPT_FILE = /\.[jt]s$/;

/** Where an app's remote functions are made. */
const REMOTE_SOURCE = '$app/server';
/** What makes one that runs on a request. `prerender` isn't one: it runs in the build, where no one is signed in. */
const REMOTE_MAKERS = ['query', 'command', 'form'];

/** Tiny's asserts, which have to be waited for. The app's own may also be plain functions, such as `assertNever()`. */
const TINY_ASSERTS = ['assertUser', 'assertRole', 'assertId'];
/** An assert's name, tiny's or the app's own: `assertRole`, `assertEditor`. */
const ASSERT = /^assert[A-Z]/;

/** Marks a remote function as meant for anyone, in the comment above it. */
const PUBLIC = /@public\b/;

type Node = ESTree.Node;
type FunctionNode = ESTree.Function | ESTree.ArrowFunctionExpression;

/** A module's top-level functions and values, by name. */
type Scope = Map<string, Node>;

/** A problem with a module. */
export type RemoteWarning = {
  /** What it's about, the same wherever it is in the file. */
  key: string;
  message: string;
  /** Where it is in the file's code. */
  position: number;
};

const isNode = (value: unknown): value is Node => {
  return typeof value === 'object' && value !== null && typeof (value as { type?: unknown }).type === 'string';
};

/** The nodes `node` holds, directly. */
const childrenOf = (node: Node) => {
  return Object.values(node).flat().filter(isNode);
};

const isFunction = (node: Node | undefined): node is FunctionNode => {
  return (
    node?.type === 'ArrowFunctionExpression' ||
    node?.type === 'FunctionExpression' ||
    node?.type === 'FunctionDeclaration'
  );
};

/** `node` without what TypeScript wraps it in: `… as T`, `… satisfies T`, `…!`, `(…)`. */
const unwrap = (node: Node): Node => {
  if (
    node.type === 'TSAsExpression' ||
    node.type === 'TSSatisfiesExpression' ||
    node.type === 'TSNonNullExpression' ||
    node.type === 'ParenthesizedExpression'
  ) {
    return unwrap(node.expression);
  }
  return node;
};

/** The name of the function `call` calls: `name` in `name(…)`, or in `name.member(…)` with `members`. */
const calleeOf = (call: ESTree.CallExpression, { members = false } = {}) => {
  const { callee } = call;
  if (callee.type === 'Identifier') {
    return callee.name;
  }
  if (members && callee.type === 'MemberExpression' && callee.object.type === 'Identifier') {
    return callee.object.name;
  }
  return undefined;
};

/** A call, and whether the code around it waits for it: awaits or returns it, itself or in a `Promise.all([…])`. */
type Call = { node: ESTree.CallExpression; isWaited: boolean };

/** The calls in `node`, those in the functions inside it too. */
const callsIn = (node: Node, isWaited = false): Call[] => {
  const waits = () => {
    if (node.type === 'AwaitExpression' || node.type === 'ReturnStatement') {
      return true;
    }
    if (node.type === 'UnaryExpression' || isFunction(node) || node.type.endsWith('Statement')) {
      return false;
    }
    return isWaited;
  };
  const calls = childrenOf(node).flatMap((child) => {
    // An arrow's expression is what it returns
    const isReturned = node.type === 'ArrowFunctionExpression' && node.expression && child === node.body;
    return callsIn(child, isReturned || waits());
  });
  return node.type === 'CallExpression' ? [{ node, isWaited }, ...calls] : calls;
};

/** Whether `fn` waits for an assert, one `isAssert` names, itself or in a function of its module it waits for. */
const isAsserted = (fn: Node, scope: Scope, isAssert: (name: string) => boolean, seen = new Set<Node>()): boolean => {
  if (seen.has(fn)) {
    return false;
  }
  seen.add(fn);
  return callsIn(fn).some(({ node, isWaited }) => {
    const name = calleeOf(node);
    if (!isWaited || name === undefined) {
      return false;
    }
    const local = scope.get(name);
    return isAssert(name) || (isFunction(local) && isAsserted(local, scope, isAssert, seen));
  });
};

/** What `program` imports from its sources that end with `source`, by the names it has here: `{ local: imported }`. */
const importsFrom = (program: ESTree.Program, source: RegExp) => {
  const imports = new Map<string, string>();
  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration' || !source.test(statement.source.value)) {
      continue;
    }
    for (const specifier of statement.specifiers) {
      if (specifier.type === 'ImportSpecifier' && specifier.imported.type === 'Identifier') {
        imports.set(specifier.local.name, specifier.imported.name);
      }
    }
  }
  return imports;
};

/** `program`'s top-level functions and values by name, each with the statement it's in; and the names it exports. */
const readModule = (program: ESTree.Program) => {
  const scope: Scope = new Map();
  const statements = new Map<string, Node>();
  const exported = new Set<string>();
  for (const statement of program.body) {
    const isExport = statement.type === 'ExportNamedDeclaration';
    const declaration = isExport ? statement.declaration : statement;
    if (isExport && !statement.source) {
      for (const { local } of statement.specifiers) {
        if (local.type === 'Identifier') {
          exported.add(local.name);
        }
      }
    }
    const declared: [string, Node][] = [];
    if (declaration?.type === 'VariableDeclaration') {
      for (const { id, init } of declaration.declarations) {
        if (id.type === 'Identifier' && init) {
          declared.push([id.name, unwrap(init)]);
        }
      }
    } else if (declaration?.type === 'FunctionDeclaration' && declaration.id) {
      declared.push([declaration.id.name, declaration]);
    }
    for (const [name, node] of declared) {
      scope.set(name, node);
      statements.set(name, statement);
      if (isExport) {
        exported.add(name);
      }
    }
  }
  return { scope, statements, exported };
};

/** The function a remote function's `call` is given, the last of its arguments; `undefined` if it isn't in the module. */
const handlerOf = (call: ESTree.CallExpression, scope: Scope) => {
  return call.arguments
    .map((argument) => {
      const node = unwrap(argument);
      return node.type === 'Identifier' ? scope.get(node.name) : node;
    })
    .filter(isFunction)
    .at(-1);
};

/**
 * Whether to check the module `id`, its source `code`: a remote one, or one that may call tiny's asserts. The app's, or
 * the backend's where it's developed, not one of a package that is installed.
 */
export const isChecked = (code: string, id: string) => {
  const [file] = id.split('?');
  if (file.startsWith('\0') || file.includes('/node_modules/')) {
    return false;
  }
  return REMOTE_FILE.test(file) || (SCRIPT_FILE.test(file) && TINY_ASSERTS.some((name) => code.includes(name)));
};

/**
 * What's wrong with the module `id`, its source `code`: the remote functions it exports without an assert, unless
 * `@public` is in the comment above, and tiny's asserts it doesn't wait for. A handler from another module isn't
 * seen, so it isn't warned of. None if it doesn't parse: Vite says so.
 */
export const checkAsserts = (code: string, id: string): RemoteWarning[] => {
  const { program, comments, errors } = parseSync(id.split('?')[0], code);
  if (errors.length > 0) {
    return [];
  }
  const { scope, statements, exported } = readModule(program);
  const makers = importsFrom(program, new RegExp(`^${REMOTE_SOURCE.replace('$', '\\$')}$`));
  // From `@ampatspell/tiny/server`, or the backend's own `../server`
  const asserts = importsFrom(program, /\/server(\/(index|auth))?(\.js)?$/);

  /** Whether `name` here is one of tiny's asserts, maybe imported as another name. */
  const isTinyAssert = (name: string) => {
    return TINY_ASSERTS.includes(asserts.get(name) ?? '');
  };
  const isAssert = (name: string) => {
    return isTinyAssert(name) || ASSERT.test(name);
  };

  const floating = callsIn(program).flatMap(({ node, isWaited }) => {
    const name = calleeOf(node);
    if (isWaited || name === undefined || !isTinyAssert(name)) {
      return [];
    }
    return [{ name, position: node.start }];
  });

  /** Whether the comments above `statement`, since the one before it, say it's public. */
  const isPublic = (statement: Node) => {
    const previous = program.body.filter(({ end }) => end <= statement.start).at(-1);
    return comments.some(({ value, start, end }) => {
      return start >= (previous?.end ?? 0) && end <= statement.start && PUBLIC.test(value);
    });
  };

  const unasserted = [...exported].flatMap((name) => {
    const call = scope.get(name);
    const statement = statements.get(name);
    if (call?.type !== 'CallExpression' || !statement) {
      return [];
    }
    const maker = makers.get(calleeOf(call, { members: true }) ?? '');
    const handler = handlerOf(call, scope);
    if (maker === undefined || !REMOTE_MAKERS.includes(maker) || !handler) {
      return [];
    }
    // Warned of already
    const isFloating = floating.some(({ position }) => position >= handler.start && position < handler.end);
    if (isFloating || isAsserted(handler, scope, isAssert) || isPublic(statement)) {
      return [];
    }
    return [{ name, position: statement.start }];
  });

  return [
    ...unasserted.map(({ name, position }) => {
      const message =
        `Anyone can call ${name}(), signed in or not: start it with \`await assertRole('admin')\` or ` +
        '`await assertUser()`, from `@ampatspell/tiny/server`, or a function of your own that calls one, named `assert…`. ' +
        'If it is meant for anyone, say so with `@public` in the comment above it.';
      return { key: `unasserted ${name}`, message, position };
    }),
    ...floating.map(({ name, position }) => {
      const message =
        `${name}() isn't awaited, so it stops no one: what follows runs for anyone, and when it rejects, it can end ` +
        `the server. Write \`await ${name}(…)\`.`;
      return { key: `floating ${name}`, message, position };
    }),
  ];
};

/**
 * Checks modules as they're loaded, giving `warn` each problem: once, until the file's problems change, as dev
 * loads a file again with each edit of it, or of what it imports.
 */
export const createAssertsCheck = () => {
  const reported = new Map<string, string>();
  return (code: string, id: string, warn: (message: string) => void) => {
    const [file] = id.split('?');
    const warnings = checkAsserts(code, id);
    const keys = warnings.map(({ key }) => key).join('\n');
    if (reported.get(file) === keys) {
      return;
    }
    reported.set(file, keys);
    for (const { message, position } of warnings) {
      const line = code.slice(0, position).split('\n').length;
      warn(`${file}:${line}\n${message}`);
    }
  };
};
