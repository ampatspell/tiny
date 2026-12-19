**Title:** Errors thrown in a package reach `handleError` without a stack trace

### Describe the bug

Before it calls `handleError`, SvelteKit trims an unknown error's `stack` to the app's own code. When none of the frames
are the app's, it drops all of them: only `Error: message` is left. The original is overwritten, so a `handleError` that
logs the error, or reports it to a service such as Sentry, can't tell where it came from.

It happens in dev and in production. Two ordinary ways to get there:

- **The app calls a package, which fails later**, such as a database driver rejecting from a socket's or a timer's
  callback. The app's code isn't on the stack by then.
- **The package's function is the handler**, such as `export { GET } from 'some-package'`, or a remote function that a
  package exports.

In dev, a stack that does have one of the app's frames loses those above it, which include the line that threw.

### Reproduction

<!-- Link to a repository with the files in `repro/` -->

`npm install`, then `npm run dev`, and open `/timer`, `/handler` and `/through`. For production, `npm run build` and
`npm start`.

`some-package` is copied into `node_modules` after the install. As a `file:` dependency npm would symlink it, its real
path would be outside `node_modules`, and its frames would be kept.

```js
// node_modules/some-package/index.js
export const GET = () => {
  throw new Error('from a package');
};

export const query = () => {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error('from a timer in a package')), 10);
  });
};
```

```js
// src/routes/timer/+server.js
import { query } from 'some-package';

export const GET = async () => {
  await query();
  return new Response('ok');
};
```

`/handler` is `export { GET } from 'some-package'`. `/through` calls that `GET` from a handler of the app's own.

### Logs

With the default `handleError`:

```
# dev, /timer
Error: from a timer in a package

# dev, /handler
Error: from a package

# dev, /through: the line that threw, in some-package, is missing
Error: from a package
    at GET (src/routes/through/+server.js:3:26)

# production, /timer
Error: from a timer in a package

# production, /handler
Error: from a package

# production, /through
Error: from a package
    at GET (node_modules/some-package/index.js:2:9)
    at GET (src/routes/through/+server.js:3:26)
```

### Expected behaviour

When trimming would leave no frames, the stack is kept whole.

### What I found

`handle_error_and_jsonify` in `src/runtime/server/errors.js` calls `fix_stack_trace` on the error and each of its causes,
which sets `error.stack`. There are two versions of it:

- **Dev**, in `src/exports/vite/dev/index.js`, keeps the frames from the app's first one to its last one. Without any,
  `.slice(start === -1 ? end : start, end)` is empty. A comment there says that's on purpose, so that the message isn't
  duplicated.
- **Production**, in `src/runtime/server/sourcemaps.js`, drops the frames below the app's last one. Without any, `end`
  stays 0, and so `.slice(0, end)` is empty.

In production, a line without a file, such as `at Object.keys (<anonymous>)`, moves `end` too. If it's at the top, it can
be the only one left.

### Possible fix

Keep every frame when none are the app's:

```diff
 // src/exports/vite/dev/index.js
-			.slice(start === -1 ? end : start, end);
+			.slice(start === -1 ? end : start, start === -1 ? undefined : end);
```

```diff
 // src/runtime/server/sourcemaps.js
 	let end = 0;
+	let has_user_frame = false;
 …
 			if (!/[\\/]node_modules[\\/]/.test(traced?.file ?? file)) {
+				has_user_frame = true;
 				end = i + 1;
 			}
 …
-		.slice(0, end);
+		.slice(0, has_user_frame ? end : undefined);
```

With both in the reproduction, the message still shows once, `/through` is as before, and `/timer` in production is:

```
Error: from a timer in a package
    at Timeout._onTimeout (node_modules/some-package/index.js:8:29)
    at listOnTimeout (node:internal/timers:685:17)
    at process.processTimers (node:internal/timers:618:7)
```

`/handler` shows SvelteKit's own frames below the package's, which could still be trimmed. I haven't run SvelteKit's
tests with this. It doesn't change the frames that `/through` loses in dev.

### System Info

```
System:
  OS: macOS 27.2.1
  CPU: (10) arm64 Apple M4
Binaries:
  Node: 26.7.0
  npm: 11.19.0
npmPackages:
  @sveltejs/adapter-node: 6.0.7
  @sveltejs/kit: 3.5.3
  @sveltejs/vite-plugin-svelte: 7.3.3
  svelte: 5.62.0
  vite: 8.4.4
```

### Severity

serious, but I can work around it

---

Not part of the issue: file it at <https://github.com/sveltejs/kit/issues/new?template=bug_report.yml>, with
[repro/](repro) pushed as a repository of its own, which the template asks for. On 2026-12-19 `main` still had this code,
and a search of the issues found none about it. tiny works around it in
[vite/src/stacks.ts](../../vite/src/stacks.ts): remove that, and its part of vite's README, once SvelteKit has a fix.
