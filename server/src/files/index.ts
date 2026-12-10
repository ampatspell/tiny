// Files: their contents in the files directory, `<id>/<variant>`, and a row per file and variant in the database.
import { sql, type Kysely } from 'kysely';
import fs, { type FileHandle } from 'node:fs/promises';
import path from 'node:path';
import sharp, { type Sharp } from 'sharp';
import type { DatabaseService } from '../database/index.js';
import type { DB } from '../database/schema.js';
import { createId } from '../id.js';
import { createLog, formatDuration, formatSize, paint } from '../log.js';

/** The files directory in `directory`. */
export function filesDirectory(directory: string) {
  return path.join(directory, 'files');
}

/** The variant that is the file as uploaded. */
export const ORIGINAL = 'original';

/** Variant names: also their files' names in a file's directory. */
const VARIANT_NAME = /^[a-z0-9_-]+$/i;

/** A thumbnail made of each image saved. */
export interface FileThumbnail {
  /**
   * Makes the thumbnail from the original image, already upright (its EXIF orientation applied): resizes it and picks
   * its format, e.g. `(image) => image.resize(400, 400, { fit: 'inside' }).webp()`. Its content type, dimensions and
   * size are read from the result.
   */
  process(image: Sharp): Sharp | Promise<Sharp>;
}

/** Thumbnails made of each image saved, keyed by variant name (letters, digits, `-` and `_`; not `original`). */
export type FileThumbnails = Record<string, FileThumbnail>;

export interface FilesOptions {
  /** Absolute path of the directory with the files directory (e.g. `<app>/.tiny`). */
  directory: string;
  /** Thumbnails made of each image saved. @default {} */
  thumbnails?: FileThumbnails;
  /** Logs each file saved, read, deleted and swept. @default false */
  logging?: boolean;
}

/** A variant of a file: the file as uploaded (`original`), or one made from it. */
export interface FileVariant {
  /** From `createId()`: what the variant is served by. */
  id: string;
  variant: string;
  filename: string;
  contentType: string;
  /** In bytes. */
  size: number;
  /** In pixels, for images; `null` for other files. */
  width: number | null;
  height: number | null;
}

/** A file, with its variants. */
export interface StoredFile {
  id: string;
  variants: FileVariant[];
}

/** A stored variant, with its file's id. */
export interface StoredVariant extends FileVariant {
  fileId: string;
}

/** A variant and its contents, to serve. */
export interface OpenedVariant {
  variant: StoredVariant;
  /** Its contents: the file is opened when first read, so a body that's never read holds nothing open. */
  body: ReadableStream<Uint8Array>;
}

/** Keys of `R` that name a file by its id: `fileId`, `coverId`, … (a string, or `null` for none). */
export type FileKey<R> = {
  [K in keyof R]: K extends `${string}Id` ? (R[K] extends string | null | undefined ? K : never) : never;
}[keyof R] &
  string;

/** `R` with the file its `K` names as `K` without `Id` (`fileId` → `file`): `undefined` where there is none. */
export type WithFile<R, K extends string> = R & {
  [N in K extends `${infer Name}Id` ? Name : never]: StoredFile | undefined;
};

/** Files. */
export interface FilesService {
  /**
   * Stores `file` as a new file: its `original` variant and, for an image, a variant per thumbnail. An image's
   * content type and dimensions are read from the image itself. Leaves nothing behind if it fails.
   */
  saveFile(file: File): Promise<StoredFile>;
  /**
   * Stores `blob` as a new file named `filename`, as `saveFile` does: its content type is `blob`'s, if it isn't an
   * image (an image's is read from the image).
   */
  saveBlob(blob: Blob, filename: string): Promise<StoredFile>;
  /** The file with `id`, or `undefined` if there is none. */
  byId(id: string): Promise<StoredFile | undefined>;
  /** The files with `ids`, in their order, each once; ids with no file are skipped. */
  byIds(ids: string[]): Promise<StoredFile[]>;
  /**
   * `rows`, each with the file its `key` names, as `key` without `Id`: `attach(items, 'fileId')` gives each item its
   * `file`, `undefined` where there is none. In one query, for a query's rows:
   *
   *   const items = await files.attach(await db.selectFrom('galleryFiles').selectAll().execute(), 'fileId');
   */
  attach<R extends object, K extends FileKey<R>>(rows: R[], key: K): Promise<WithFile<R, K>[]>;
  /** The variant with `id` and its contents, or `undefined` if there is none or its contents can't be read (logged). */
  variant(id: string): Promise<OpenedVariant | undefined>;
  /** Deletes the file with `id`, its variants and their contents. Resolves to whether there was one. */
  destroy(id: string): Promise<boolean>;
  /**
   * Deletes the files nothing has: those no column that references `files.id` (a foreign key, e.g.
   * `references('files.id')`) holds the id of. A file's id kept anywhere else (e.g. in JSON) doesn't count. Files
   * saved in the last hour are kept, as they are uploaded before what has them is saved. Resolves to the ids of the
   * files deleted.
   */
  collect(): Promise<string[]>;
  /**
   * Deletes the folders in the files directory with no file's row: left behind by a `destroy()` that failed after
   * deleting the row, or by a row deleted some other way. Folders changed in the last hour are kept, as a `saveFile()`
   * writes its folder before its row. Resolves to the ids of the folders deleted.
   */
  sweep(): Promise<string[]>;
  /**
   * Brings images' thumbnails in line with `thumbnails`: makes those an image is missing (from its `original`), and
   * deletes the variants no thumbnail names any more. A thumbnail whose `process` changed under the same name is kept:
   * rename it to remake it. One file failing is logged, and the rest go on. Resolves to the variants made and deleted.
   */
  thumbnails(): Promise<ThumbnailsResult>;
}

/** What `FilesService.thumbnails()` did. */
export interface ThumbnailsResult {
  /** The variants made. */
  made: StoredVariant[];
  /** The variants deleted. */
  deleted: StoredVariant[];
}

/** An image's content type and dimensions, as sharp reads them; `undefined` if `buffer` isn't an image it reads. */
async function readImage(buffer: Buffer) {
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
}

/** `filename` with the extension of `contentType` (`photo.jpg`, `image/webp` → `photo.webp`). */
function withExtension(filename: string, contentType: string) {
  // `image/svg+xml` → `svg`
  const extension = contentType.slice(contentType.indexOf('/') + 1).replace(/\+.*$/, '');
  return `${path.parse(filename).name}.${extension}`;
}

/** Variants in order: `original` first, then by name. */
function compareVariants(a: FileVariant, b: FileVariant) {
  if (a.variant === ORIGINAL || b.variant === ORIGINAL) {
    return Number(b.variant === ORIGINAL) - Number(a.variant === ORIGINAL);
  }
  return a.variant.localeCompare(b.variant);
}

/** A variant for a log: `400x400 image/webp 400×300 34.2 KB`. */
function describeVariant(variant: FileVariant) {
  const dimensions = variant.width !== null && variant.height !== null ? ` ${variant.width}×${variant.height}` : '';
  return `${paint('bold', variant.variant)} ${variant.contentType}${dimensions} ${formatSize(variant.size)}`;
}

/**
 * How old a file or its folder must be to be deleted for being unused: a `saveFile()` in progress has its folder but no
 * row yet, and a file just uploaded nothing has yet, until what has it is saved.
 */
const UNUSED_AFTER_MINUTES = 60;

/** `identifier` quoted for SQL: `"gallery_files"`. */
function quote(identifier: string) {
  return `"${identifier.replaceAll('"', '""')}"`;
}

/** Bytes read from a file at a time. */
const CHUNK_SIZE = 64 * 1024;

/**
 * The contents of the file at `filename`, opened when first read: a stream that's never read holds nothing open.
 * Closed once read to the end, if reading fails, or when the stream is cancelled.
 */
function readLazily(filename: string) {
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
}

function checkThumbnails(thumbnails: FileThumbnails) {
  for (const name of Object.keys(thumbnails)) {
    if (name === ORIGINAL || !VARIANT_NAME.test(name)) {
      throw new Error(`[tiny] "${name}" can't be a thumbnail's name: use letters, digits, - and _, but not "original"`);
    }
  }
  return thumbnails;
}

/** The files service, over the database service (migrated: the server's `files` and `file_variants` tables). */
export function createFiles<T extends DB>(database: DatabaseService<T>, options: FilesOptions): FilesService {
  // Only the server's tables are used, which `T` extends: see `createUsers()`
  const db = database.db as unknown as Kysely<DB>;
  const directory = filesDirectory(options.directory);
  const thumbnails = checkThumbnails(options.thumbnails ?? {});
  const log = createLog('files', 'magenta', options.logging ?? false);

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

  /** See `FilesService.byIds()`. */
  const byIds = async (ids: string[]): Promise<StoredFile[]> => {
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
  const collect = async (): Promise<string[]> => {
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
    const result = ids.length > 0 ? `${ids.length} unused` : 'nothing';
    log(`${formatDuration(performance.now() - started)}   collected ${result}`);
    return ids;
  };

  const saveFile = async (file: File): Promise<StoredFile> => {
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
    const variants = [{ variant: original, contents: buffer }];

    const fileDirectory = path.join(directory, id);
    try {
      if (image) {
        for (const [name, thumbnail] of Object.entries(thumbnails)) {
          variants.push(await makeThumbnail(buffer, file.name, name, thumbnail));
        }
      }
      await fs.mkdir(fileDirectory, { recursive: true });
      for (const { variant, contents } of variants) {
        await fs.writeFile(path.join(fileDirectory, variant.variant), contents);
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
      const message = error instanceof Error ? error.message : String(error);
      log(
        `${formatDuration(performance.now() - started)} ${paint('red', '✗')} save ${file.name} ${paint('red', `— ${message}`)}`,
      );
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

  /** For `thumbnails()`: makes `file`'s missing thumbnails and deletes its unneeded variants. */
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
    const missing =
      original.width === null
        ? []
        : Object.entries(thumbnails).filter(([name]) => {
            return !names.has(name);
          });
    const unneeded = variants.filter((variant) => {
      return variant.variant !== ORIGINAL && !Object.hasOwn(thumbnails, variant.variant);
    });
    if (missing.length === 0 && unneeded.length === 0) {
      return;
    }

    const started = performance.now();
    const fileDirectory = path.join(directory, fileId);
    const made: StoredVariant[] = [];
    try {
      if (missing.length > 0) {
        const buffer = await fs.readFile(path.join(fileDirectory, ORIGINAL));
        for (const [name, thumbnail] of missing) {
          const { variant, contents } = await makeThumbnail(buffer, original.filename, name, thumbnail);
          await fs.writeFile(path.join(fileDirectory, name), contents);
          made.push({ ...variant, fileId });
        }
      }
      await db.transaction().execute(async (trx) => {
        if (made.length > 0) {
          await trx.insertInto('fileVariants').values(made).execute();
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
      const message = error instanceof Error ? error.message : String(error);
      log(
        `${formatDuration(performance.now() - started)} ${paint('red', '✗')} thumbnails of ${fileId} ${paint('red', `— ${message}`)}`,
      );
      console.error(`[tiny] Updating the thumbnails of file ${fileId} failed`, error);
      return;
    }
    // After the rows, as `destroy()`: what's left if this fails is unused contents, not rows without them
    for (const variant of unneeded) {
      await fs.rm(path.join(fileDirectory, variant.variant), { force: true });
    }
    result.made.push(...made);
    result.deleted.push(...unneeded);

    const changes = [
      ...made.map((variant) => {
        return `made ${describeVariant(variant)}`;
      }),
      ...unneeded.map((variant) => {
        return `deleted ${paint('bold', variant.variant)}`;
      }),
    ];
    log(`${formatDuration(performance.now() - started)}   thumbnails of ${fileId}: ${changes.join(', ')}`);
  };

  /** See `FilesService.thumbnails()`. */
  const updateAllThumbnails = async (): Promise<ThumbnailsResult> => {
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
    const result: ThumbnailsResult = { made: [], deleted: [] };
    // One at a time: each holds an original image in memory
    for (const [fileId, variants] of files) {
      await updateThumbnails(fileId, variants, result);
    }
    log(
      `${formatDuration(performance.now() - started)}   thumbnails of ${files.size} file(s): made ${result.made.length}, deleted ${result.deleted.length}`,
    );
    return result;
  };

  const saveBlob = (blob: Blob, filename: string): Promise<StoredFile> => {
    return saveFile(new File([blob], filename, { type: blob.type }));
  };

  return {
    saveFile,
    saveBlob,

    async byId(id) {
      const [file] = await byIds([id]);
      return file;
    },

    byIds,

    async attach(rows, key) {
      const ids = rows
        .map((row) => {
          return row[key] as string | null | undefined;
        })
        .filter((id): id is string => {
          return typeof id === 'string';
        });
      const found = new Map(
        (await byIds(ids)).map((file) => {
          return [file.id, file];
        }),
      );
      const name = key.slice(0, -'Id'.length);
      return rows.map((row) => {
        const id = row[key] as string | null | undefined;
        return { ...row, [name]: id ? found.get(id) : undefined } as WithFile<typeof row, typeof key>;
      });
    },

    async variant(id) {
      const started = performance.now();
      const variant = await db
        .selectFrom('fileVariants')
        .select(['id', 'fileId', 'variant', 'filename', 'contentType', 'size', 'width', 'height'])
        .where('id', '=', id)
        .executeTakeFirst();
      if (!variant) {
        log(`${formatDuration(performance.now() - started)}   read variant ${id}: ${paint('yellow', 'none')}`);
        return undefined;
      }
      const filename = path.join(directory, variant.fileId, variant.variant);
      // A missing file is found here, not halfway through a response
      try {
        await fs.stat(filename);
      } catch (error) {
        console.error(`[tiny] Variant ${id} of file ${variant.fileId} can't be read`, error);
        return undefined;
      }
      log(`${formatDuration(performance.now() - started)}   read ${variant.fileId}/${describeVariant(variant)}`);
      return { variant, body: readLazily(filename) };
    },

    async destroy(id) {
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
    },

    async collect() {
      // Its queries, run every hour, would only bury the log: what it deleted is logged
      return await database.quietly(collect);
    },

    async sweep() {
      const started = performance.now();
      let entries;
      try {
        entries = await fs.readdir(directory, { withFileTypes: true });
      } catch (error) {
        // No file saved yet
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
          log(`${formatDuration(performance.now() - started)}   swept nothing: no files yet`);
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
      const result =
        swept.length > 0
          ? `${swept.length} unused of ${entries.length} folder(s)`
          : `nothing: ${entries.length} folder(s), none unused`;
      log(`${formatDuration(performance.now() - started)}   swept ${result}`);
      return swept;
    },

    async thumbnails() {
      // A query or two per file, on every start, would only bury the log: what it changed is logged
      return await database.quietly(updateAllThumbnails);
    },
  };
}
