// Reads what server code asserts of who calls it: the remote functions a module exports, each with who it lets in, and
// the asserts that aren't waited for, in a remote function or in other server code, such as a wrapper one calls.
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
/** Marks one that pages only call for those it lets in, in the comment above it. */
const GUARDED = /@guarded\b/;

type Node = ESTree.Node;
type FunctionNode = ESTree.Function | ESTree.ArrowFunctionExpression;

/** A module's top-level functions and values, by name. */
type Scope = Map<string, Node>;

/** Who a remote function lets in, as far as its asserts tell: those it always waits for, before it may return. */
export type Admits = {
  /** Whether only signed-in users. */
  signedIn: boolean;
  /** Only those with one of these roles; `undefined` if its asserts don't name them. */
  roles: string[] | undefined;
};

/** A remote function a module exports. */
export type Remote = {
  name: string;
  /** What makes it: `query`, `command` or `form`. */
  maker: string;
  /** The line it's on. */
  line: number;
  /** Whether it waits for an assert, somewhere. */
  isAsserted: boolean;
  /** Whether it's one of `floating`'s, which is warned of instead. */
  isFloating: boolean;
  isPublic: boolean;
  isGuarded: boolean;
  admits: Admits;
};

/** One of tiny's asserts, by its name in the module, that the code around it doesn't wait for. */
export type FloatingAssert = { name: string; line: number };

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

/** Where a call is. */
type Place = {
  /** Whether the code around it waits for it: awaits or returns it, itself or in a `Promise.all([…])`. */
  isWaited: boolean;
  /** Whether it may not run: in an `if`, a `&&`, a loop, a `try`, or a function inside the one it's in. */
  isConditional: boolean;
};

type Call = Place & { node: ESTree.CallExpression };

/** What may not run what's in it. */
const CONDITIONAL = /^(If|Switch|Try|For|ForIn|ForOf|While|DoWhile)Statement$|^(Conditional|Logical)Expression$/;

/** The calls in `node`, those in the functions inside it too. */
const callsIn = (
  node: Node,
  { isWaited, isConditional }: Place = { isWaited: false, isConditional: false },
): Call[] => {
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
    return callsIn(child, {
      isWaited: isReturned || waits(),
      isConditional: isConditional || CONDITIONAL.test(node.type) || isFunction(child),
    });
  });
  return node.type === 'CallExpression' ? [{ node, isWaited, isConditional }, ...calls] : calls;
};

/** Whether `node` holds a `return` of the function it's in. */
const returns = (node: Node): boolean => {
  return node.type === 'ReturnStatement' || childrenOf(node).some((child) => !isFunction(child) && returns(child));
};

/** The calls `fn` always waits for before it may return: not those after an early `return`. */
const certainCalls = (fn: FunctionNode) => {
  const { body } = fn;
  const statements: Node[] = body?.type === 'BlockStatement' ? body.body : [fn];
  const end = statements.findIndex(returns);
  return (end === -1 ? statements : statements.slice(0, end + 1))
    .flatMap((statement) => callsIn(statement))
    .filter(({ isWaited, isConditional }) => isWaited && !isConditional)
    .map(({ node }) => node);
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

/** Whether `file` is a remote module. */
export const isRemoteFile = (file: string) => {
  return REMOTE_FILE.test(file);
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
  return isRemoteFile(file) || (SCRIPT_FILE.test(file) && TINY_ASSERTS.some((name) => code.includes(name)));
};

/**
 * What the module `id`, its source `code`, asserts: the remote functions it exports, and tiny's asserts it doesn't wait
 * for. A remote function whose handler is from another module isn't among them, as what it asserts isn't seen. Nothing
 * if it doesn't parse: Vite says so.
 */
export const readAsserts = (code: string, id: string): { remotes: Remote[]; floating: FloatingAssert[] } => {
  const { program, comments, errors } = parseSync(id.split('?')[0], code);
  if (errors.length > 0) {
    return { remotes: [], floating: [] };
  }
  const lineOf = (position: number) => code.slice(0, position).split('\n').length;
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

  /** Whether the comments above `statement`, since the one before it, have `tag`. */
  const isTagged = (statement: Node, tag: RegExp) => {
    const previous = program.body.filter(({ end }) => end <= statement.start).at(-1);
    return comments.some(({ value, start, end }) => {
      return start >= (previous?.end ?? 0) && end <= statement.start && tag.test(value);
    });
  };

  /** Who `fn` lets in, by tiny's asserts it always waits for, itself or in a function of its module it calls. */
  const admitsOf = (fn: FunctionNode, seen = new Set<Node>()): Admits => {
    const admits: Admits = { signedIn: false, roles: undefined };
    const narrow = ({ signedIn, roles }: Admits) => {
      admits.signedIn ||= signedIn;
      if (roles) {
        admits.roles = admits.roles?.filter((role) => roles.includes(role)) ?? roles;
      }
    };
    if (seen.has(fn)) {
      return admits;
    }
    seen.add(fn);
    for (const call of certainCalls(fn)) {
      const name = calleeOf(call) ?? '';
      const local = scope.get(name);
      if (isTinyAssert(name)) {
        const roles = call.arguments.map((argument) => {
          return argument.type === 'Literal' && typeof argument.value === 'string' ? argument.value : undefined;
        });
        const named = roles.filter((role) => role !== undefined);
        const isNamed = asserts.get(name) === 'assertRole' && named.length > 0 && named.length === roles.length;
        narrow({ signedIn: true, roles: isNamed ? named : undefined });
      } else if (isFunction(local)) {
        narrow(admitsOf(local, seen));
      }
    }
    return admits;
  };

  const remotes = [...exported].flatMap((name): Remote[] => {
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
    return [
      {
        name,
        maker,
        line: lineOf(statement.start),
        isAsserted: isAsserted(handler, scope, isAssert),
        isFloating: floating.some(({ position }) => position >= handler.start && position < handler.end),
        isPublic: isTagged(statement, PUBLIC),
        isGuarded: isTagged(statement, GUARDED),
        admits: admitsOf(handler),
      },
    ];
  });

  return { remotes, floating: floating.map(({ name, position }) => ({ name, line: lineOf(position) })) };
};
