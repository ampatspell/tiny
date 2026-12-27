// Files: their contents in the files directory, `<id>/<variant>`, and a row per file and variant in the database.
import { sql } from 'kysely';
import fs, { type FileHandle } from 'node:fs/promises';
import path from 'node:path';
import sharp, { type Sharp } from 'sharp';
import type { DatabaseService } from '../database/index.js';
import type { DB } from '../database/schema.js';
import { currentTimestamp, serverTablesOf } from '../database/sql.js';
import { createReport, type OnError } from '../errors.js';
import { createLog, formatDuration, formatSize, paint } from '../log.js';
import { createId } from '../id.js';
import { run } from '../utils.js';

/** The files directory in `directory`. */
export const filesDirectory = (directory: string) => {
  return path.join(directory, 'files');
};

/** The variant that is the file as uploaded. */
export const ORIGINAL = 'original';

/** Variant names: also their files' names in a file's directory. */
const VARIANT_NAME = /^[a-z0-9_-]+$/i;

/** What a thumbnail of an image will be, worked out without making it. */
export type ThumbnailPlan = {
  /** Its MIME type (e.g. `image/webp`). */
  contentType: string;
  /** In pixels. */
  width: number;
  height: number;
};

/** A thumbnail made of each image saved: when it's saved, or, if `lazy`, when the thumbnail is first read. */
export type FileThumbnail = {
  /**
   * Makes the thumbnail from the original image, already upright (its EXIF orientation applied): resizes it and picks
   * its format, e.g. `(image) => image.resize(400, 400, { fit: 'inside' }).webp()`. Its content type, dimensions and
   * size are read from the result.
   */
  process(image: Sharp): Sharp | Promise<Sharp>;
  /**
   * What `process` makes of an upright image `width` × `height`, without making it: a lazy thumbnail's content type
   * and dimensions until it's made. Where the thumbnail made differs (sharp can round a pixel differently), the variant
   * takes the made one's.
   */
  plan?(width: number, height: number): ThumbnailPlan;
  /** Made when first read instead of when the image is saved, as `plan` says until then. Needs `plan`. @default false */
  lazy?: boolean;
};

/** Thumbnails made of each image saved, keyed by variant name (letters, digits, `-` and `_`; not `original`). */
export type FileThumbnails = Record<string, FileThumbnail>;

export type FilesOptions = {
  /** Absolute path of the directory with the files directory (e.g. `<app>/.tiny`). */
  directory: string;
  /** Thumbnails made of each image saved. @default {} */
  thumbnails?: FileThumbnails;
  /** Logs each file saved, read, deleted and swept. @default false */
  logging?: boolean;
  /** Called with each error the files service catches and carries on from, such as a thumbnail it couldn't make. */
  onError?: OnError;
};

/** A variant of a file: the file as uploaded (`original`), or one made from it, named by `V`. */
export type FileVariant<V extends string = string> = {
  /** From `createId()`: what the variant is served by. */
  id: string;
  variant: V;
  filename: string;
  contentType: string;
  /** In bytes; `null` for a lazy thumbnail not made yet. */
  size: number | null;
  /** In pixels, for images; `null` for other files. A lazy thumbnail not made yet has its planned ones. */
  width: number | null;
  height: number | null;
};

/** A file, with its variants, named by `V`. */
export type StoredFile<V extends string = string> = {
  id: string;
  variants: FileVariant<V>[];
};

/** A stored variant, with its file's id. */
export type StoredVariant = FileVariant & {
  fileId: string;
};

/** A variant and its contents, to serve. */
export type OpenedVariant = {
  /** Made: a lazy thumbnail is made when it's first opened, so its `size` is known. */
  variant: StoredVariant & { size: number };
  /** Its contents: the file is opened when first read, so a body that's never read holds nothing open. */
  body: ReadableStream<Uint8Array>;
};

/** Keys of `R` that name a file by its id: `fileId`, `coverId`, … (a string, or `null` for none). */
export type FileKey<R> = {
  [K in keyof R]: K extends `${string}Id` ? (R[K] extends string | null | undefined ? K : never) : never;
}[keyof R] &
  string;

/**
 * `R` with the file its `K` names as `K` without `Id` (`fileId` → `file`), its variants named by `V`: `undefined` where
 * there is none.
 */
export type WithFile<R, K extends string, V extends string = string> = R & {
  [N in K extends `${infer Name}Id` ? Name : never]: StoredFile<V> | undefined;
};

export type UpdateThumbnailsOptions = {
  /** Stops once the file being updated is done, when it aborts, such as for shutting down. */
  signal?: AbortSignal;
};

/** What `FilesService.thumbnails()` did. */
export type ThumbnailsResult = {
  /** The variants made. */
  made: StoredVariant[];
  /** The lazy thumbnails' variants added, to be made when first read. */
  planned: StoredVariant[];
  /** The variants deleted. */
  deleted: StoredVariant[];
};

/** An image's content type and dimensions, as sharp reads them; `undefined` if `buffer` isn't an image it reads. */
const readImage = async (buffer: Buffer) => {
  try {
    const metadata = await sharp(buffer).metadata();
    if (!metadata.mediaType) {
      return undefined;
    }
    // As displayed: rotated by its EXIF orientation (e.g. a portrait photo stored landscape)
    const { width, height } = metadata.autoOrient;
    return { contentType: metadata.mediaType, width, height };
  } catch {
    return undefined;
  }
};

/** `filename` with the extension of `contentType` (`photo.jpg`, `image/webp` → `photo.webp`). */
const withExtension = (filename: string, contentType: string) => {
  // `image/svg+xml` → `svg`
  const extension = contentType.slice(contentType.indexOf('/') + 1).replace(/\+.*$/, '');
  return `${path.parse(filename).name}.${extension}`;
};

/** Variants in order: `original` first, then by name. */
const compareVariants = (a: FileVariant, b: FileVariant) => {
  if (a.variant === ORIGINAL || b.variant === ORIGINAL) {
    return Number(b.variant === ORIGINAL) - Number(a.variant === ORIGINAL);
  }
  return a.variant.localeCompare(b.variant);
};

/** A variant for a log: `400x400 image/webp 400×300 34.2 KB`, or `… lazy` for a lazy thumbnail not made yet. */
const describeVariant = (variant: FileVariant) => {
  const dimensions = variant.width !== null && variant.height !== null ? ` ${variant.width}×${variant.height}` : '';
  const size = variant.size === null ? 'lazy' : formatSize(variant.size);
  return `${paint('bold', variant.variant)} ${variant.contentType}${dimensions} ${size}`;
};

/**
 * How old a file or its folder must be to be deleted for being unused: a `saveFile()` in progress has its folder but no
 * row yet, and a file just uploaded nothing has yet, until what has it is saved.
 */
const UNUSED_AFTER_MINUTES = 60;

/** `identifier` quoted for SQL: `"gallery_files"`. */
const quote = (identifier: string) => {
  return `"${identifier.replaceAll('"', '""')}"`;
};

/** Bytes read from a file at a time. */
const CHUNK_SIZE = 64 * 1024;

/**
 * The contents of the file at `filename`, opened when first read: a stream that's never read holds nothing open.
 * Closed once read to the end, if reading fails, or when the stream is cancelled.
 */
const readLazily = (filename: string) => {
  let handle: FileHandle | undefined;
  let closed = false;

  const close = async () => {
    closed = true;
    const opened = handle;
    handle = undefined;
    // Waits for a read in progress
    await opened?.close();
  };

  return new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        try {
          if (!handle) {
            const opened = await fs.open(filename);
            // Cancelled while it was being opened
            if (closed) {
              await opened.close();
              return;
            }
            handle = opened;
          }
          const buffer = new Uint8Array(CHUNK_SIZE);
          const { bytesRead } = await handle.read(buffer, 0, CHUNK_SIZE, null);
          if (closed) {
            return;
          }
          if (bytesRead === 0) {
            await close();
            controller.close();
          } else {
            controller.enqueue(buffer.subarray(0, bytesRead));
          }
        } catch (error) {
          await close();
          throw error;
        }
      },
      async cancel() {
        await close();
      },
    },
    // Not read ahead: `pull` is only called for a read, so nothing is opened until then
    { highWaterMark: 0 },
  );
};

const checkThumbnails = (thumbnails: FileThumbnails) => {
  for (const name of Object.keys(thumbnails)) {
    if (name === ORIGINAL || !VARIANT_NAME.test(name)) {
      throw new Error(`[tiny] "${name}" can't be a thumbnail's name: use letters, digits, - and _, but not "original"`);
    }
    if (thumbnails[name]?.lazy && !thumbnails[name].plan) {
      throw new Error(`[tiny] Thumbnail "${name}" is lazy, so it needs a plan`);
    }
  }
  return thumbnails;
};

/** The files service. `V` names the variants: `original` and the thumbnails'. */
export type FilesService<V extends string = string> = {
  /**
   * Stores `file` as a new file: its `original` variant and, for an image, a variant per thumbnail, a lazy one
   * planned but not made. An image's content type and dimensions are read from the image itself. Leaves nothing
   * behind if it fails.
   */
  saveFile: (file: File) => Promise<StoredFile>;
  /**
   * Stores `blob` as a new file named `filename`, as `saveFile` does: its content type is `blob`'s, if it isn't an
   * image (an image's is read from the image).
   */
  saveBlob: (blob: Blob, filename: string) => Promise<StoredFile>;
  /** The file with `id`, or `undefined` if there is none. */
  byId: (id: string) => Promise<StoredFile | undefined>;
  /** The files with `ids`, in their order, each once; ids with no file are skipped. */
  byIds: (ids: string[]) => Promise<StoredFile[]>;
  /**
   * `rows`, each with the file its `key` names, as `key` without `Id`: `attach(items, 'fileId')` gives each item its
   * `file`, `undefined` where there is none. In one query, for a query's rows:
   *
   *   const items = await files.attach(await db.selectFrom('galleryFiles').selectAll().execute(), 'fileId');
   *
   * With `variants`, each file has only those of its variants, and its type names only those (e.g. `['400x400']`, to
   * not give out its `original`).
   */
  attach: <R extends object, K extends FileKey<R>, S extends V = V>(
    rows: R[],
    key: K,
    variants?: readonly S[],
  ) => Promise<WithFile<R, K, S>[]>;
  /**
   * The variant with `id` and its contents, or `undefined` if there is none or its contents can't be read (logged).
   * A lazy thumbnail not made yet is made first, once however many read it at the same time.
   */
  variant: (id: string) => Promise<OpenedVariant | undefined>;
  /** Deletes the file with `id`, its variants and their contents. Resolves to whether there was one. */
  destroy: (id: string) => Promise<boolean>;
  /**
   * Deletes the files nothing has: those no column that references `files.id` (a foreign key, e.g.
   * `references('files.id')`) holds the id of. A file's id kept anywhere else (e.g. in JSON) doesn't count. Files
   * saved in the last hour are kept, as they are uploaded before what has them is saved. Resolves to the ids of the
   * files deleted.
   */
  collect: () => Promise<string[]>;
  /**
   * Deletes the folders in the files directory with no file's row: left behind by a `destroy()` that failed after
   * deleting the row, or by a row deleted some other way. Folders changed in the last hour are kept, as a
   * `saveFile()` writes its folder before its row. Resolves to the ids of the folders deleted.
   */
  sweep: () => Promise<string[]>;
  /**
   * Brings images' thumbnails in line with `thumbnails`: makes those an image is missing (from its `original`), plans
   * the lazy ones, makes those planned that are no longer lazy, and deletes the variants no thumbnail names any more. A
   * thumbnail whose `process` changed under the same name is kept: rename it to remake it. One file failing is logged,
   * and the rest go on. Once `signal` aborts, the files left are skipped: a later call goes on from there. Resolves to
   * the variants made, planned and deleted.
   */
  thumbnails: (options?: UpdateThumbnailsOptions) => Promise<ThumbnailsResult>;
};

/**
 * The files service, over the database service (migrated: the server's `files` and `file_variants` tables). `V` names
 * the variants: `original` and the thumbnails'.
 */
export const createFiles = <T extends DB, V extends string = string>(
  database: DatabaseService<T>,
  options: FilesOptions,
): FilesService<V> => {
  const db = serverTablesOf(database);
  const directory = filesDirectory(options.directory);
  const definitions = checkThumbnails(options.thumbnails ?? {});
  const log = createLog('files', 'magenta', options.logging ?? false);
  const report = createReport(options.onError);

  /** The thumbnail `name` of the image in `buffer`, with its contents. */
  const makeThumbnail = async (buffer: Buffer, filename: string, name: string, thumbnail: FileThumbnail) => {
    const processed = await thumbnail.process(sharp(buffer).autoOrient());
    const contents = await processed.toBuffer();
    const image = await readImage(contents);
    if (!image) {
      throw new Error(`[tiny] Thumbnail "${name}" isn't an image`);
    }
    const variant: FileVariant = {
      id: createId(),
      variant: name,
      filename: withExtension(filename, image.contentType),
      contentType: image.contentType,
      size: contents.byteLength,
      width: image.width,
      height: image.height,
    };
    return { variant, contents };
  };

  /** The variant of lazy thumbnail `name` of an upright image `width` × `height`, from its plan: not made yet. */
  const planThumbnail = (dimensions: { width: number; height: number }, filename: string, name: string) => {
    const plan = definitions[name]?.plan;
    if (!plan) {
      throw new Error(`[tiny] Thumbnail "${name}" has no plan`);
    }
    const { contentType, width, height } = plan(dimensions.width, dimensions.height);
    const variant: FileVariant = {
      id: createId(),
      variant: name,
      filename: withExtension(filename, contentType),
      contentType,
      size: null,
      width,
      height,
    };
    return variant;
  };

  /** Lazy thumbnails being made, by variant id: one read many times at once is made once. */
  const making = new Map<string, Promise<(StoredVariant & { size: number }) | undefined>>();

  /** For `makePlanned()`: makes `planned` and updates its row. */
  const makePlannedNow = async (planned: StoredVariant) => {
    const started = performance.now();
    const fileDirectory = path.join(directory, planned.fileId);
    // Renamed into place once written: a read at the same time never sees part of it
    const temporary = path.join(fileDirectory, `${planned.variant}.${createId()}.tmp`);
    try {
      const thumbnail = definitions[planned.variant];
      if (!thumbnail) {
        throw new Error(`[tiny] Thumbnail "${planned.variant}" isn't defined any more`);
      }
      const buffer = await fs.readFile(path.join(fileDirectory, ORIGINAL));
      const { variant, contents } = await makeThumbnail(buffer, planned.filename, planned.variant, thumbnail);
      await fs.writeFile(temporary, contents);
      await fs.rename(temporary, path.join(fileDirectory, planned.variant));
      const { filename, contentType, size, width, height } = variant;
      // Its contents first: if this fails, the next read makes it again
      await db
        .updateTable('fileVariants')
        .set({ filename, contentType, size, width, height, updatedAt: currentTimestamp() })
        .where('id', '=', planned.id)
        .execute();
      const made = { ...planned, filename, contentType, size: contents.byteLength, width, height };
      const unplanned = width !== planned.width || height !== planned.height || contentType !== planned.contentType;
      // E.g. a pixel off: sharp can round a JPEG it shrinks as it loads differently. The row now has the made one's
      const replanned = unplanned ? ` (planned ${planned.width}×${planned.height} ${planned.contentType})` : '';
      log(
        `${formatDuration(performance.now() - started)}   made ${planned.fileId}/${describeVariant(made)}${replanned}`,
      );
      return made;
    } catch (error) {
      await fs.rm(temporary, { force: true });
      const duration = formatDuration(performance.now() - started);
      const message = error instanceof Error ? error.message : String(error);
      log(`${duration} ${paint('red', '✗')} make ${planned.fileId}/${planned.variant} ${paint('red', `— ${message}`)}`);
      report({
        message: `Making thumbnail "${planned.variant}" of file ${planned.fileId} failed`,
        error,
        context: { fileId: planned.fileId, variant: planned.variant },
      });
      return undefined;
    }
  };

  /**
   * Makes the lazy thumbnail `planned`, not made yet, and updates its row: resolves to it made, or `undefined` if it
   * can't be (logged). Made once, however many ask for it at the same time.
   */
  const makePlanned = (planned: StoredVariant) => {
    const pending = making.get(planned.id);
    if (pending) {
      return pending;
    }
    const promise = makePlannedNow(planned).finally(() => {
      making.delete(planned.id);
    });
    making.set(planned.id, promise);
    return promise;
  };

  /** See `FilesService.byIds()`. */
  const byIds = async (ids: string[]) => {
    const unique = [...new Set(ids)];
    if (unique.length === 0) {
      return [];
    }
    const files = await db.selectFrom('files').select('id').where('id', 'in', unique).execute();
    if (files.length === 0) {
      return [];
    }
    const rows = await db
      .selectFrom('fileVariants')
      .select(['id', 'fileId', 'variant', 'filename', 'contentType', 'size', 'width', 'height'])
      .where(
        'fileId',
        'in',
        files.map((file) => {
          return file.id;
        }),
      )
      .execute();
    const variants = new Map<string, FileVariant[]>(
      files.map((file) => {
        return [file.id, []];
      }),
    );
    for (const { fileId, ...variant } of rows) {
      variants.get(fileId)?.push(variant);
    }
    const found: StoredFile[] = [];
    for (const id of unique) {
      const fileVariants = variants.get(id);
      if (fileVariants) {
        found.push({ id, variants: fileVariants.sort(compareVariants) });
      }
    }
    return found;
  };

  /** See `FilesService.collect()`. */
  const collectUnused = async () => {
    const started = performance.now();
    const tables = await sql<{ name: string }>`
      select name from sqlite_master where type = 'table' and name not like 'sqlite_%'
    `.execute(db);
    // The columns that hold a file's id, but its own variants'
    const references: string[] = [];
    for (const { name } of tables.rows) {
      if (name === 'file_variants') {
        continue;
      }
      const keys = await sql<{ table: string; from: string; to: string | null }>`
        select "table", "from", "to" from pragma_foreign_key_list(${name})
      `.execute(db);
      for (const key of keys.rows) {
        // `to` is `null` for a reference to the primary key
        if (key.table === 'files' && (key.to === 'id' || key.to === null)) {
          const column = quote(key.from);
          references.push(`and id not in (select ${column} from ${quote(name)} where ${column} is not null)`);
        }
      }
    }
    // `created_at` is UTC `YYYY-MM-DD HH:MM:SS`, as `datetime()`; variants go with their files (`on delete cascade`)
    const deleted = await sql<{ id: string }>`
      delete from files where created_at < datetime('now', ${`-${UNUSED_AFTER_MINUTES} minutes`})
      ${sql.raw(references.join(' '))} returning id
    `.execute(db);
    const ids = deleted.rows.map((row) => {
      return row.id;
    });
    // After the rows, as `destroy()`: what's left if this fails, `sweep()` deletes
    for (const id of ids) {
      await fs.rm(path.join(directory, id), { recursive: true, force: true });
    }
    const result = ids.length > 0 ? `deleted ${ids.length} unused file(s)` : 'no unused files to delete';
    log(`${formatDuration(performance.now() - started)}   ${result}`);
    return ids;
  };

  const saveFile = async (file: File) => {
    const started = performance.now();
    const id = createId();
    const buffer = Buffer.from(await file.arrayBuffer());
    const image = await readImage(buffer);
    const original: FileVariant = {
      id: createId(),
      variant: ORIGINAL,
      filename: file.name,
      // The browser's guess is from the file's extension
      contentType: image?.contentType ?? (file.type || 'application/octet-stream'),
      size: buffer.byteLength,
      width: image?.width ?? null,
      height: image?.height ?? null,
    };
    // A lazy thumbnail has no contents until it's first read
    const variants: { variant: FileVariant; contents?: Buffer }[] = [{ variant: original, contents: buffer }];

    const fileDirectory = path.join(directory, id);
    try {
      if (image) {
        for (const [name, thumbnail] of Object.entries(definitions)) {
          if (thumbnail.lazy) {
            variants.push({ variant: planThumbnail(image, file.name, name) });
          } else {
            variants.push(await makeThumbnail(buffer, file.name, name, thumbnail));
          }
        }
      }
      await fs.mkdir(fileDirectory, { recursive: true });
      for (const { variant, contents } of variants) {
        if (contents) {
          await fs.writeFile(path.join(fileDirectory, variant.variant), contents);
        }
      }
      await db.transaction().execute(async (trx) => {
        await trx.insertInto('files').values({ id }).execute();
        await trx
          .insertInto('fileVariants')
          .values(
            variants.map(({ variant }) => {
              return { fileId: id, ...variant };
            }),
          )
          .execute();
      });
    } catch (error) {
      await fs.rm(fileDirectory, { recursive: true, force: true });
      const duration = formatDuration(performance.now() - started);
      const message = error instanceof Error ? error.message : String(error);
      log(`${duration} ${paint('red', '✗')} save ${file.name} ${paint('red', `— ${message}`)}`);
      throw error;
    }

    const described = variants.map(({ variant }) => {
      return describeVariant(variant);
    });
    log(`${formatDuration(performance.now() - started)}   saved ${id} ${file.name}: ${described.join(', ')}`);

    return {
      id,
      variants: variants.map(({ variant }) => {
        return variant;
      }),
    };
  };

  /**
   * For `thumbnails()`: makes `file`'s missing thumbnails (plans the lazy ones), makes those planned that are no longer
   * lazy, and deletes its unneeded variants.
   */
  const updateThumbnails = async (fileId: string, variants: StoredVariant[], result: ThumbnailsResult) => {
    const original = variants.find((variant) => {
      return variant.variant === ORIGINAL;
    });
    if (!original) {
      return;
    }
    const names = new Set(
      variants.map((variant) => {
        return variant.variant;
      }),
    );
    // Only images have thumbnails: their originals have dimensions
    const dimensions = run(() => {
      if (original.width === null || original.height === null) {
        return undefined;
      }
      return { width: original.width, height: original.height };
    });
    const missing = Object.entries(definitions).filter(([name]) => {
      return dimensions && !names.has(name);
    });
    // Planned while they were lazy
    const unmade = variants.filter((variant) => {
      return (
        variant.size === null && Object.hasOwn(definitions, variant.variant) && !definitions[variant.variant]?.lazy
      );
    });
    const unneeded = variants.filter((variant) => {
      return variant.variant !== ORIGINAL && !Object.hasOwn(definitions, variant.variant);
    });
    if (missing.length === 0 && unmade.length === 0 && unneeded.length === 0) {
      return;
    }

    const started = performance.now();
    const fileDirectory = path.join(directory, fileId);
    const made: StoredVariant[] = [];
    const planned: StoredVariant[] = [];
    try {
      const eager = missing.filter(([, thumbnail]) => {
        return !thumbnail.lazy;
      });
      if (eager.length > 0) {
        const buffer = await fs.readFile(path.join(fileDirectory, ORIGINAL));
        for (const [name, thumbnail] of eager) {
          const { variant, contents } = await makeThumbnail(buffer, original.filename, name, thumbnail);
          await fs.writeFile(path.join(fileDirectory, name), contents);
          made.push({ ...variant, fileId });
        }
      }
      if (dimensions) {
        for (const [name, thumbnail] of missing) {
          if (thumbnail.lazy) {
            planned.push({ ...planThumbnail(dimensions, original.filename, name), fileId });
          }
        }
      }
      await db.transaction().execute(async (trx) => {
        if (made.length > 0 || planned.length > 0) {
          await trx
            .insertInto('fileVariants')
            .values([...made, ...planned])
            .execute();
        }
        if (unneeded.length > 0) {
          await trx
            .deleteFrom('fileVariants')
            .where(
              'id',
              'in',
              unneeded.map((variant) => {
                return variant.id;
              }),
            )
            .execute();
        }
      });
    } catch (error) {
      for (const variant of made) {
        await fs.rm(path.join(fileDirectory, variant.variant), { force: true });
      }
      const duration = formatDuration(performance.now() - started);
      const message = error instanceof Error ? error.message : String(error);
      log(`${duration} ${paint('red', '✗')} thumbnails of ${fileId} ${paint('red', `— ${message}`)}`);
      report({ message: `Updating the thumbnails of file ${fileId} failed`, error, context: { fileId } });
      return;
    }
    // After the rows, as `destroy()`: what's left if this fails is unused contents, not rows without them
    for (const variant of unneeded) {
      await fs.rm(path.join(fileDirectory, variant.variant), { force: true });
    }

    const changes = [
      ...made.map((variant) => {
        return `made ${describeVariant(variant)}`;
      }),
      ...planned.map((variant) => {
        return `planned ${describeVariant(variant)}`;
      }),
      ...unneeded.map((variant) => {
        return `deleted ${paint('bold', variant.variant)}`;
      }),
    ];
    if (changes.length > 0) {
      log(`${formatDuration(performance.now() - started)}   thumbnails of ${fileId}: ${changes.join(', ')}`);
    }

    // Each logs that it's made, or its own failure, and the rest go on
    for (const variant of unmade) {
      const done = await makePlanned(variant);
      if (done) {
        made.push(done);
      }
    }
    result.made.push(...made);
    result.planned.push(...planned);
    result.deleted.push(...unneeded);
  };

  /** See `FilesService.thumbnails()`. */
  const updateAllThumbnails = async (signal: AbortSignal | undefined) => {
    const started = performance.now();
    const rows = await db
      .selectFrom('fileVariants')
      .select(['id', 'fileId', 'variant', 'filename', 'contentType', 'size', 'width', 'height'])
      .execute();
    const files = new Map<string, StoredVariant[]>();
    for (const row of rows) {
      const variants = files.get(row.fileId);
      if (variants) {
        variants.push(row);
      } else {
        files.set(row.fileId, [row]);
      }
    }
    const result: ThumbnailsResult = { made: [], planned: [], deleted: [] };
    // One at a time: each holds an original image in memory
    for (const [fileId, variants] of files) {
      if (signal?.aborted) {
        break;
      }
      await updateThumbnails(fileId, variants, result);
    }
    const duration = formatDuration(performance.now() - started);
    const { made, planned, deleted } = result;
    const counts = `made ${made.length}, planned ${planned.length}, deleted ${deleted.length}`;
    log(`${duration}   thumbnails of ${files.size} file(s): ${counts}`);
    return result;
  };

  const saveBlob = (blob: Blob, filename: string) => {
    return saveFile(new File([blob], filename, { type: blob.type }));
  };

  const byId = async (id: string): Promise<StoredFile | undefined> => {
    const [file] = await byIds([id]);
    return file;
  };

  const variant = async (id: string) => {
    const started = performance.now();
    const found = await db
      .selectFrom('fileVariants')
      .select(['id', 'fileId', 'variant', 'filename', 'contentType', 'size', 'width', 'height'])
      .where('id', '=', id)
      .executeTakeFirst();
    if (!found) {
      log(`${formatDuration(performance.now() - started)}   read variant ${id}: ${paint('yellow', 'none')}`);
      return undefined;
    }
    // A lazy thumbnail is made on its first read
    const variant = await run(async () => {
      if (found.size === null) {
        return await makePlanned(found);
      }
      return { ...found, size: found.size };
    });
    if (!variant) {
      return undefined;
    }
    const filename = path.join(directory, variant.fileId, variant.variant);
    // A missing file is found here, not halfway through a response
    try {
      await fs.stat(filename);
    } catch (error) {
      report({
        message: `Variant ${id} of file ${variant.fileId} can't be read`,
        error,
        context: { fileId: variant.fileId, variantId: id },
      });
      return undefined;
    }
    log(`${formatDuration(performance.now() - started)}   read ${variant.fileId}/${describeVariant(variant)}`);
    return { variant, body: readLazily(filename) };
  };

  const destroy = async (id: string) => {
    const started = performance.now();
    // Its variants' rows go with it (`on delete cascade`)
    const result = await db.deleteFrom('files').where('id', '=', id).executeTakeFirst();
    if (result.numDeletedRows === 0n) {
      log(`${formatDuration(performance.now() - started)}   delete ${id}: ${paint('yellow', 'none')}`);
      return false;
    }
    // After the rows: if this fails, what's left is unused contents, not rows without them
    await fs.rm(path.join(directory, id), { recursive: true, force: true });
    log(`${formatDuration(performance.now() - started)}   deleted ${id}`);
    return true;
  };

  const collect = async () => {
    // Its queries, run every hour, would only bury the log: what it deleted is logged
    return await database.quietly(collectUnused);
  };

  const sweep = async () => {
    const started = performance.now();
    let entries;
    try {
      entries = await fs.readdir(directory, { withFileTypes: true });
    } catch (error) {
      // No file saved yet
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        log(`${formatDuration(performance.now() - started)}   no leftover folders to delete: no files yet`);
        return [];
      }
      throw error;
    }
    // Run every hour with `collect()`: not logged, as its queries
    const rows = await database.quietly(() => {
      return db.selectFrom('files').select('id').execute();
    });
    const ids = new Set(
      rows.map((row) => {
        return row.id;
      }),
    );
    const before = Date.now() - UNUSED_AFTER_MINUTES * 60 * 1000;
    const swept: string[] = [];
    for (const entry of entries) {
      if (!entry.isDirectory() || ids.has(entry.name)) {
        continue;
      }
      const folder = path.join(directory, entry.name);
      const stats = await fs.stat(folder);
      if (stats.mtimeMs > before) {
        continue;
      }
      await fs.rm(folder, { recursive: true, force: true });
      swept.push(entry.name);
    }
    const result = run(() => {
      if (swept.length > 0) {
        return `deleted ${swept.length} leftover folder(s) of ${entries.length}`;
      }
      return `no leftover folders to delete, of ${entries.length}`;
    });
    log(`${formatDuration(performance.now() - started)}   ${result}`);
    return swept;
  };

  const thumbnails = async ({ signal }: UpdateThumbnailsOptions = {}) => {
    // A query or two per file, on every start, would only bury the log: what it changed is logged
    return await database.quietly(() => updateAllThumbnails(signal));
  };

  const attach = async <R extends object, K extends FileKey<R>, S extends V = V>(
    rows: R[],
    key: K,
    variants?: readonly S[],
  ) => {
    const ids = rows
      .map((row) => {
        return row[key] as string | null | undefined;
      })
      .filter((id): id is string => {
        return typeof id === 'string';
      });
    const found = new Map(
      (await byIds(ids)).map((file) => {
        if (variants) {
          const only = file.variants.filter((variant) => {
            return (variants as readonly string[]).includes(variant.variant);
          });
          return [file.id, { ...file, variants: only }];
        }
        return [file.id, file];
      }),
    );
    const name = key.slice(0, -'Id'.length);
    return rows.map((row) => {
      const id = row[key] as string | null | undefined;
      return { ...row, [name]: id ? found.get(id) : undefined } as WithFile<R, K, S>;
    });
  };

  return {
    saveFile,
    saveBlob,
    byId,
    byIds,
    attach,
    variant,
    destroy,
    collect,
    sweep,
    thumbnails,
  };
};
