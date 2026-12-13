// Reproduces the two Svelte language server bugs in issue.md: an import from a symlinked workspace package that failed
// to resolve keeps failing after the file it needs is created, or after the package's `exports` gains the entry.
//
// It builds a small workspace in a temporary folder, then for each case starts the language server, opens
// app/src/App.svelte, makes the change, sends the workspace/didChangeWatchedFiles event, edits App.svelte, and reports
// whether "Cannot find module" is still there. It exits with 1 when a case with the event VS Code sends fails.
//
// Usage: node repro.mjs [path to the svelte-language-server package]
// Without a path, it uses the one in the installed Svelte for VS Code extension. To test a fix, point it at
// packages/language-server of a built language-tools checkout.

import { spawn } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const findInstalledServer = () => {
  const extensions = join(homedir(), '.vscode/extensions');
  const svelte = readdirSync(extensions)
    .filter((name) => name.startsWith('svelte.svelte-vscode-'))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .at(-1);
  if (!svelte) {
    throw new Error(`No Svelte for VS Code extension in ${extensions}: pass the svelte-language-server package's path`);
  }
  return join(extensions, svelte, 'node_modules/svelte-language-server');
};

const serverDir = resolve(process.argv[2] ?? findInstalledServer());
const serverPackage = JSON.parse(readFileSync(join(serverDir, 'package.json'), 'utf8'));
// The client side of an LSP connection, from the server's own dependency
const lsp = createRequire(join(serverDir, 'package.json'))('vscode-languageserver/node');

const url = (path) => pathToFileURL(path).href;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const write = (path, text) => {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, text);
};
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

const libPackage = (exports) => json({ name: 'lib', type: 'module', exports });
const entry = (name) => ({ types: `./dist/${name}.d.ts`, default: `./dist/${name}.js` });
const declaration = (name) => `export declare const ${name}: string;\n`;
const module = (name) => `export const ${name} = '${name}';\n`;
const component = (name) => `<script lang="ts">\n  import { ${name} } from 'lib/${name}';\n</script>\n\n{${name}}\n`;

// The workspace: app imports lib through node_modules/lib → ../lib, as npm and pnpm workspaces link it
const createWorkspace = () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'svelte-ls-repro-')));
  write(join(root, 'package.json'), json({ private: true, workspaces: ['lib', 'app'] }));
  mkdirSync(join(root, 'lib/dist'), { recursive: true });
  write(join(root, 'app/package.json'), json({ name: 'app', private: true, type: 'module' }));
  write(
    join(root, 'app/tsconfig.json'),
    json({
      compilerOptions: { module: 'esnext', moduleResolution: 'bundler', target: 'esnext', strict: true, noEmit: true },
      include: ['src'],
    }),
  );
  mkdirSync(join(root, 'node_modules'));
  symlinkSync('../lib', join(root, 'node_modules/lib'), 'dir');
  return root;
};

const cases = [
  {
    name: 'create lib/dist/a.d.ts',
    import: 'a',
    setup: (root) => {
      write(join(root, 'lib/package.json'), libPackage({ './a': entry('a') }));
    },
    change: (root) => {
      write(join(root, 'lib/dist/a.d.ts'), declaration('a'));
      write(join(root, 'lib/dist/a.js'), module('a'));
    },
    events: [
      { path: 'lib/dist/a.d.ts', type: lsp.FileChangeType.Created, sentByVSCode: true },
      { path: 'node_modules/lib/dist/a.d.ts', type: lsp.FileChangeType.Created, sentByVSCode: false },
    ],
  },
  {
    name: "add ./b to lib's exports",
    import: 'b',
    setup: (root) => {
      write(join(root, 'lib/package.json'), libPackage({ './a': entry('a') }));
      write(join(root, 'lib/dist/b.d.ts'), declaration('b'));
      write(join(root, 'lib/dist/b.js'), module('b'));
    },
    change: (root) => {
      write(join(root, 'lib/package.json'), libPackage({ './a': entry('a'), './b': entry('b') }));
    },
    events: [
      { path: 'lib/package.json', type: lsp.FileChangeType.Changed, sentByVSCode: true },
      { path: 'node_modules/lib/package.json', type: lsp.FileChangeType.Changed, sentByVSCode: false },
    ],
  },
];

// Starts the server on the workspace, and returns App.svelte's diagnostics before and after the change
const run = async (root, testCase, event) => {
  const app = join(root, 'app/src/App.svelte');
  const text = component(testCase.import);
  write(app, text);

  const server = spawn(process.execPath, [join(serverDir, 'bin/server.js'), '--stdio'], { cwd: root });
  server.stderr.resume();
  const connection = lsp.createMessageConnection(
    new lsp.StreamMessageReader(server.stdout),
    new lsp.StreamMessageWriter(server.stdin),
  );
  connection.onRequest('client/registerCapability', () => null);
  connection.onRequest('window/workDoneProgress/create', () => null);
  connection.onRequest('workspace/configuration', (params) => params.items.map(() => ({})));
  connection.onNotification('window/logMessage', () => {});

  let diagnostics = [];
  let waiting = [];
  connection.onNotification('textDocument/publishDiagnostics', (params) => {
    if (params.uri === url(app)) {
      diagnostics = params.diagnostics.map((diagnostic) => diagnostic.message);
      waiting.forEach((done) => done());
      waiting = [];
    }
  });
  // Waits for the next diagnostics, then a little longer for a later update to settle
  const settle = async (timeout) => {
    await new Promise((done) => {
      const timer = setTimeout(done, timeout);
      waiting.push(() => {
        clearTimeout(timer);
        done();
      });
    });
    await sleep(1500);
  };
  connection.listen();

  try {
    await connection.sendRequest('initialize', {
      processId: process.pid,
      rootUri: url(root),
      workspaceFolders: [{ uri: url(root), name: 'repro' }],
      capabilities: {
        workspace: {
          configuration: true,
          // as VS Code does: the server registers its watchers instead of watching files itself
          didChangeWatchedFiles: { dynamicRegistration: true, relativePatternSupport: true },
        },
        textDocument: { publishDiagnostics: {} },
      },
      initializationOptions: { configuration: {} },
    });
    connection.sendNotification('initialized', {});
    connection.sendNotification('textDocument/didOpen', {
      textDocument: { uri: url(app), languageId: 'svelte', version: 1, text },
    });
    await settle(30_000);
    const before = diagnostics;

    testCase.change(root);
    connection.sendNotification('workspace/didChangeWatchedFiles', {
      changes: [{ uri: url(join(root, event.path)), type: event.type }],
    });
    await settle(8000);
    // As typing in App.svelte would, so its diagnostics are computed again whatever the event did
    connection.sendNotification('textDocument/didChange', {
      textDocument: { uri: url(app), version: 2 },
      contentChanges: [{ text: `${text}\n` }],
    });
    await settle(8000);
    return { before, after: diagnostics };
  } finally {
    connection.dispose();
    server.kill();
  }
};

const missing = (messages) => messages.some((message) => message.startsWith('Cannot find module'));

// What happened to the import, from App.svelte's diagnostics before and after the change
const describe = (before, after) => {
  if (!missing(before)) {
    return `not reproduced: no "Cannot find module" before the change (${JSON.stringify(before)})`;
  }
  return missing(after) ? 'still "Cannot find module" (bug)' : 'resolved';
};

console.log(`svelte-language-server ${serverPackage.version}, ${serverDir}\n`);

let failed = false;
for (const testCase of cases) {
  for (const event of testCase.events) {
    const root = createWorkspace();
    try {
      testCase.setup(root);
      const { before, after } = await run(root, testCase, event);
      const result = describe(before, after);
      if (event.sentByVSCode && missing(before) && missing(after)) {
        failed = true;
      }
      const sender = event.sentByVSCode ? 'the path VS Code sends' : 'the symlinked path';
      console.log(`${testCase.name}, event for ${sender} (${event.path}): ${result}`);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }
}

process.exit(failed ? 1 : 0);
