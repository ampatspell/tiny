// An app's folder in a bucket, and what's where in it:
//
//   <prefix>/files/<id>/original
//   <prefix>/database/<name>.sqlite.gz
//   <prefix>/database/<name>.json       what the copy has: a `BackupContents`
import fs from 'node:fs';
import path from 'node:path';
import type { S3Settings } from '../settings.js';
import { toDigits } from '../utils.js';
import { createS3Client } from './client.js';

/**
 * A file a backup needs: its original.
 *
 * @internal
 */
export type BackupFile = {
  id: string;
  /** In bytes. */
  size: number;
};

/**
 * What a backup has, kept beside its database.
 *
 * @internal
 */
export type BackupContents = {
  /** The database's size, uncompressed, in bytes. */
  databaseSize: number;
  /** How many users it has. */
  users: number;
  /** The files it needs. */
  files: BackupFile[];
};

/**
 * A backup in a bucket.
 *
 * @internal
 */
export type Backup = {
  /** When it was made, as `YYYYMMDDHHMMSSmmm` (UTC). */
  name: string;
  /** When it was made. */
  date: Date;
  /** The database's size, compressed, in bytes. */
  size: number;
};

/** A backup's name: when it was made. */
const NAME = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{3})$/;

/** As `createId()` makes them: a file's folder is named after it, so it can't be just any text. */
const FILE_ID = /^[\w-]+$/;

/** A backup's name, made at `date`. */
export const backupName = (date: Date) => {
  return toDigits(date);
};

/** When the backup `name` was made. */
const backupDate = (name: string) => {
  return new Date(name.replace(NAME, '$1-$2-$3T$4:$5:$6.$7Z'));
};

const isCount = (value: unknown) => {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
};

/** The `BackupContents` in `text`, JSON. Throws if it's anything else. */
const parseContents = (text: string) => {
  const contents = JSON.parse(text) as Partial<BackupContents> | null;
  const files = contents?.files;
  const isValid =
    isCount(contents?.databaseSize) &&
    isCount(contents?.users) &&
    Array.isArray(files) &&
    files.every((file) => typeof file?.id === 'string' && FILE_ID.test(file.id) && isCount(file.size));
  if (!isValid) {
    throw new Error("It isn't a backup's list of files");
  }
  return contents as BackupContents;
};

/**
 * The folder `settings` name, `prefix`, in their bucket.
 *
 * @internal
 */
export const createBackupFolder = (settings: S3Settings) => {
  const client = createS3Client(settings);
  const filesPrefix = `${settings.prefix}/files/`;
  const databasePrefix = `${settings.prefix}/database/`;
  const fileKey = (id: string) => `${filesPrefix}${id}/original`;
  const databaseKey = (name: string) => `${databasePrefix}${name}.sqlite.gz`;
  const contentsKey = (name: string) => `${databasePrefix}${name}.json`;

  const list = async (signal?: AbortSignal) => {
    const sizes = new Map(
      (await client.list(databasePrefix, signal)).map(({ key, size }) => [key.slice(databasePrefix.length), size]),
    );
    const names = [...new Set([...sizes.keys()].map((file) => file.slice(0, file.indexOf('.'))))];
    const backups: Backup[] = [];
    const incomplete: string[] = [];
    for (const name of names.filter((name) => NAME.test(name))) {
      const size = sizes.get(`${name}.sqlite.gz`);
      if (size !== undefined && sizes.has(`${name}.json`)) {
        backups.push({ name, date: backupDate(name), size });
      } else {
        incomplete.push(name);
      }
    }
    return { backups: backups.sort((a, b) => b.name.localeCompare(a.name)), incomplete };
  };

  const listFiles = async (signal?: AbortSignal) => {
    const files = new Map<string, number>();
    for (const { key, size } of await client.list(filesPrefix, signal)) {
      const id = key.slice(filesPrefix.length, -'/original'.length);
      if (FILE_ID.test(id) && key === fileKey(id)) {
        files.set(id, size);
      }
    }
    return files;
  };

  const readContents = async (name: string, signal?: AbortSignal) => {
    const text = await client.getText(contentsKey(name), signal);
    try {
      return parseContents(text);
    } catch (error) {
      throw new Error(`[tiny] S3: ${contentsKey(name)} can't be read`, { cause: error });
    }
  };

  const writeContents = async (name: string, contents: BackupContents, signal?: AbortSignal) => {
    await client.putText(contentsKey(name), JSON.stringify(contents), signal);
  };

  const uploadDatabase = async (name: string, file: string, signal?: AbortSignal) => {
    return await client.putFile(databaseKey(name), file, signal);
  };

  const downloadDatabase = async (name: string, file: string, signal?: AbortSignal) => {
    await client.getFile(databaseKey(name), file, { gunzip: true, signal });
  };

  const uploadFile = async (id: string, file: string, signal?: AbortSignal) => {
    return await client.putFile(fileKey(id), file, signal);
  };

  const downloadFile = async (id: string, file: string, signal?: AbortSignal) => {
    await client.getFile(fileKey(id), file, { signal });
  };

  const remove = async (name: string, signal?: AbortSignal) => {
    // The database first: without it, what's left isn't taken for a backup
    await client.remove(databaseKey(name), signal);
    await client.remove(contentsKey(name), signal);
  };

  const removeFile = async (id: string, signal?: AbortSignal) => {
    await client.remove(fileKey(id), signal);
  };

  return {
    /** Where it is: the service's URL, the bucket and the folder. */
    location: `${settings.endpoint}/${settings.bucket}/${settings.prefix}`,

    /**
     * The backups in it, the latest first, and the names of those `incomplete`: cut short as they were made or
     * deleted, so without their database or their list of files.
     */
    list,

    /** The size, in bytes, of each file in it, by the file's id: those of every backup. */
    listFiles,

    /** What the backup `name` has. Rejects if its list is missing, or can't be read. */
    readContents,

    /** Uploads the list of what the backup `name` has. */
    writeContents,

    /** Uploads `file`, compressed with gzip, as the backup `name`'s database. Resolves to its size, in bytes. */
    uploadDatabase,

    /** Downloads the backup `name`'s database to `file`, uncompressed. */
    downloadDatabase,

    /** Uploads `file` as the original of the file `id`. Resolves to its size, in bytes. */
    uploadFile,

    /** Downloads the original of the file `id` to `file`. */
    downloadFile,

    /** Deletes the backup `name`, but not its files: others may need them. */
    remove,

    /** Deletes the original of the file `id`. */
    removeFile,
  };
};

/**
 * An app's folder in a bucket.
 *
 * @internal
 */
export type BackupFolder = ReturnType<typeof createBackupFolder>;

/** In the app's data: the location of the folder it belongs to. */
export const OWNER_FILE = 'backup-folder';

/**
 * Whether the data in `directory` belongs to `folder`: it was last backed up there, or restored from there. Another
 * instance's data would push this one's backups out, and the other way round.
 *
 * @internal
 */
export const belongsTo = (directory: string, folder: Pick<BackupFolder, 'location'>) => {
  const file = path.join(directory, OWNER_FILE);
  return fs.existsSync(file) && fs.readFileSync(file, 'utf8').trim() === folder.location;
};

/** Makes the data in `directory` belong to `folder`. */
export const setOwner = (directory: string, folder: Pick<BackupFolder, 'location'>) => {
  fs.writeFileSync(path.join(directory, OWNER_FILE), `${folder.location}\n`);
};
