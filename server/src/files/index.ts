// Files: their contents in the files directory, `<id>/<variant>`, and a row per file and variant in the database.
import type { Kysely } from 'kysely';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { DatabaseService } from '../database/index.js';
import type { DB } from '../database/schema.js';
import { createId } from '../id.js';

/** The files directory in `directory`. */
export function filesDirectory(directory: string) {
  return path.join(directory, 'files');
}

/** The variant that is the file as uploaded. */
export const ORIGINAL = 'original';

export interface FilesOptions {
  /** Absolute path of the directory with the files directory (e.g. `<app>/.local`). */
  directory: string;
}

/** A variant of a file: the file as uploaded (`original`), or one made from it. */
export interface FileVariant {
  variant: string;
  filename: string;
  contentType: string;
  /** In bytes. */
  size: number;
  /** In pixels, for images; `null` for other files or until known. */
  width: number | null;
  height: number | null;
}

/** A file, with its variants. */
export interface StoredFile {
  id: string;
  variants: FileVariant[];
}

/** Files. */
export interface FilesService {
  /** The files directory. */
  directory: string;
  /**
   * Stores `file` as a new file, with only its `original` variant for now (no thumbnails, no image
   * dimensions). Leaves nothing behind if it fails.
   */
  save(file: File): Promise<StoredFile>;
}

/** The files service, over the database service (migrated: the server's `files` and `file_variants` tables). */
export function createFiles<T extends DB>(database: DatabaseService<T>, options: FilesOptions): FilesService {
  // Only the server's tables are used, which `T` extends: see `createUsers()`
  const db = database.db as unknown as Kysely<DB>;
  const directory = filesDirectory(options.directory);

  return {
    directory,

    async save(file) {
      const id = createId();
      const original: FileVariant = {
        variant: ORIGINAL,
        filename: file.name,
        contentType: file.type || 'application/octet-stream',
        size: file.size,
        width: null,
        height: null,
      };

      const fileDirectory = path.join(directory, id);
      try {
        await fs.mkdir(fileDirectory, { recursive: true });
        await fs.writeFile(path.join(fileDirectory, original.variant), file.stream());
        await db.transaction().execute(async (trx) => {
          await trx.insertInto('files').values({ id }).execute();
          await trx
            .insertInto('fileVariants')
            .values({
              id: createId(),
              fileId: id,
              variant: original.variant,
              filename: original.filename,
              contentType: original.contentType,
              size: original.size,
              width: original.width,
              height: original.height,
            })
            .execute();
        });
      } catch (error) {
        await fs.rm(fileDirectory, { recursive: true, force: true });
        throw error;
      }

      return { id, variants: [original] };
    },
  };
}
