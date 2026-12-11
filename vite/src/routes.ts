/* eslint-disable @typescript-eslint/no-explicit-any -- the fs patches wrap node:fs's overloaded signatures */
/**
 * Virtual route files for SvelteKit.
 *
 * SvelteKit has no API for adding routes: it discovers them by walking `src/routes`
 * with `fs.existsSync` / `fs.readdirSync` / `fs.statSync` (in the same Node process
 * as Vite). We patch those calls so the walk also sees files that only exist in
 * memory. Kit then emits imports to them by path, and the plugin's
 * `resolveId`/`load` hooks serve their contents through Vite as usual.
 *
 * Only paths that were registered here are affected; everything else goes to
 * the real `fs`.
 */
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';

/** Absolute file path → contents. */
const files = new Map<string, string>();
/** Absolute directory path → names of virtual children (files or dirs). */
const dirs = new Map<string, Set<string>>();

export const setVirtualFiles = (entries: Record<string, string>) => {
  files.clear();
  dirs.clear();
  for (const [file, contents] of Object.entries(entries)) {
    files.set(path.resolve(file), contents);
  }
  for (const file of files.keys()) {
    // register every ancestor as a (possibly partly) virtual directory, up to the
    // first one that really exists
    let child = file;
    let dir = path.dirname(child);
    while (dir !== child) {
      let children = dirs.get(dir);
      if (!children) {
        dirs.set(dir, (children = new Set()));
      }
      children.add(path.basename(child));
      if (realExists(dir)) {
        break;
      }
      child = dir;
      dir = path.dirname(dir);
    }
  }
  install();
};

export const getVirtualFile = (file: string): string | undefined => {
  return files.get(file);
};

export const isVirtualFile = (file: string): boolean => {
  return files.has(file);
};

/** Maps an import specifier to a virtual file, if it is one; its query is kept. */
export const resolveVirtualFile = (id: string, importer: string | undefined, root: string) => {
  const [file] = id.split('?', 1);
  const candidates = file.startsWith('.')
    ? importer
      ? [path.resolve(path.dirname(importer.split('?', 1)[0]), file)]
      : []
    : path.isAbsolute(file)
      ? [file, path.join(root, file)] // absolute, or root-relative ("/src/…")
      : [];
  const match = candidates.find(isVirtualFile);
  return match && match + id.slice(file.length);
};

// ---------------------------------------------------------------------------

const real = {
  existsSync: fs.existsSync,
  statSync: fs.statSync,
  lstatSync: fs.lstatSync,
  readdirSync: fs.readdirSync,
  readFileSync: fs.readFileSync,
};

let installed = false;

/** Whether a path exists on disk (not counting virtual files). */
export const realExists = (p: string) => {
  return real.existsSync(p);
};

const key = (p: fs.PathLike): string | undefined => {
  if (typeof p === 'string') {
    return path.resolve(p);
  }
  if (p instanceof URL && p.protocol === 'file:') {
    return path.resolve(decodeURIComponent(p.pathname));
  }
  return undefined;
};

const isVirtualDir = (p: string) => {
  return dirs.has(p) && !realExists(p);
};

const fakeStats = (isDir: boolean, size = 0): fs.Stats => {
  const now = new Date();
  return Object.assign(Object.create(fs.Stats.prototype), {
    dev: 0,
    ino: 0,
    mode: isDir ? 0o40755 : 0o100644,
    nlink: 1,
    uid: 0,
    gid: 0,
    rdev: 0,
    size,
    blksize: 4096,
    blocks: 0,
    atimeMs: now.getTime(),
    mtimeMs: now.getTime(),
    ctimeMs: now.getTime(),
    birthtimeMs: now.getTime(),
    atime: now,
    mtime: now,
    ctime: now,
    birthtime: now,
    isFile: () => !isDir,
    isDirectory: () => isDir,
    isSymbolicLink: () => false,
    isBlockDevice: () => false,
    isCharacterDevice: () => false,
    isFIFO: () => false,
    isSocket: () => false,
  });
};

const fakeDirent = (parent: string, name: string) => {
  const isDir = dirs.has(path.join(parent, name));
  return {
    name,
    parentPath: parent,
    path: parent,
    isFile: () => !isDir,
    isDirectory: () => isDir,
    isSymbolicLink: () => false,
    isBlockDevice: () => false,
    isCharacterDevice: () => false,
    isFIFO: () => false,
    isSocket: () => false,
  } as fs.Dirent;
};

const install = () => {
  if (installed) {
    return;
  }
  installed = true;

  // node:fs functions are writable at runtime; its typings mark some read-only
  const mutableFs = fs as Record<keyof typeof real, unknown>;

  mutableFs.existsSync = ((p: fs.PathLike) => {
    const k = key(p);
    if (k && (files.has(k) || dirs.has(k))) {
      return true;
    }
    return real.existsSync(p);
  }) as typeof fs.existsSync;

  const stat = (orig: typeof fs.statSync) => {
    return ((p: fs.PathLike, opts?: any) => {
      const k = key(p);
      if (k && files.has(k)) {
        return fakeStats(false, Buffer.byteLength(files.get(k)!));
      }
      if (k && isVirtualDir(k)) {
        return fakeStats(true);
      }
      return orig(p, opts);
    }) as typeof fs.statSync;
  };
  mutableFs.statSync = stat(real.statSync);
  mutableFs.lstatSync = stat(real.lstatSync);

  mutableFs.readdirSync = ((p: fs.PathLike, opts?: any) => {
    const k = key(p);
    const children = k ? dirs.get(k) : undefined;
    if (!k || !children) {
      return real.readdirSync(p, opts);
    }

    const withTypes = typeof opts === 'object' && opts?.withFileTypes;
    const existing: any[] = realExists(k) ? (real.readdirSync(p, opts) as any[]) : [];
    const names = new Set(existing.map((e) => (typeof e === 'string' ? e : e.name)));
    const extra = [...children].filter((n) => !names.has(n));
    return [...existing, ...extra.map((n) => (withTypes ? fakeDirent(k, n) : n))];
  }) as typeof fs.readdirSync;

  mutableFs.readFileSync = ((p: any, opts?: any) => {
    const k = typeof p === 'number' ? undefined : key(p);
    if (k && files.has(k)) {
      const contents = files.get(k)!;
      const encoding = typeof opts === 'string' ? opts : opts?.encoding;
      return encoding ? contents : Buffer.from(contents);
    }
    return real.readFileSync(p, opts);
  }) as typeof fs.readFileSync;

  // Vite reads sources with fs/promises (e.g. to inline them into sourcemaps)
  const realReadFile = fs.promises.readFile;
  (fs.promises as Record<string, unknown>).readFile = ((p: any, opts?: any) => {
    const k = typeof p === 'string' || p instanceof URL ? key(p) : undefined;
    if (k && files.has(k)) {
      const contents = files.get(k)!;
      const encoding = typeof opts === 'string' ? opts : opts?.encoding;
      return Promise.resolve(encoding ? contents : Buffer.from(contents));
    }
    return realReadFile(p, opts);
  }) as typeof fs.promises.readFile;

  // virtual paths are their own real paths
  const isVirtual = (k: string | undefined): k is string => {
    return !!k && (files.has(k) || isVirtualDir(k));
  };
  const realRealpath = fs.promises.realpath;
  (fs.promises as Record<string, unknown>).realpath = ((p: any, opts?: any) => {
    const k = key(p);
    return isVirtual(k) ? Promise.resolve(k) : realRealpath(p, opts);
  }) as typeof fs.promises.realpath;
  const realRealpathSync = fs.realpathSync;
  const realpathSync = ((p: any, opts?: any) => {
    const k = key(p);
    return isVirtual(k) ? k : realRealpathSync(p, opts);
  }) as typeof fs.realpathSync;
  realpathSync.native = ((p: any, opts?: any) => {
    const k = key(p);
    return isVirtual(k) ? k : realRealpathSync.native(p, opts);
  }) as typeof fs.realpathSync.native;
  (fs as Record<string, unknown>).realpathSync = realpathSync;

  // keep `import { readdirSync } from 'node:fs'` named bindings in sync too
  syncBuiltinESMExports();
};
