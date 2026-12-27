import { noCloneTag } from './utils/clone';
import { hashCodeTag } from './utils/equals';
import { Model } from './utils/models';
import { defer } from './utils/promise';
import { basename } from './utils/string';
import type { Size } from './utils/utils';
import type { ResolvedPathname } from '$app/types';
import { preview } from 'virtual:tiny/thumbnails';
import { resolve } from '$app/paths';
import type { FileVariant, StoredFile } from '@ampatspell/tiny-server';

/** @internal */
export const ORIGINAL = 'original';

const isImageType = (contentType: string) => {
  return contentType.startsWith('image/');
};

/** A remote file's variant: the file as uploaded (`original`), or one of its thumbnails. */
export class RemoteFileVariant extends Model {
  protected readonly meta = this.defineMeta({ serialized: ['identifier'] });

  constructor(private readonly data: FileVariant) {
    super();
  }

  /** Its name: `original`, or a thumbnail's. */
  readonly identifier = $derived.by(() => this.data.variant);
  readonly contentType = $derived.by(() => this.data.contentType);
  /** In bytes; `null` for a lazy thumbnail not made yet. */
  readonly size = $derived.by(() => this.data.size);
  /** In pixels, for images. */
  readonly dimensions = $derived.by<Size | undefined>(() => {
    const { width, height } = this.data;
    if (width && height) {
      return { width, height };
    }
  });
  /** Where it's served. */
  readonly url: ResolvedPathname = $derived.by(() => resolveVariant(this.data.id));
}

const createRemoteFileVariant = (data: FileVariant) => {
  return new RemoteFileVariant(data);
};

/** A file on the server, as `files.asRemote()` makes it from what is stored. */
export class RemoteFile extends Model {
  // Not its `name`, which throws without the original
  protected readonly meta = this.defineMeta({ serialized: ['id'] });

  readonly type = 'remote';
  /** Only a local file has one. */
  readonly file = undefined;

  constructor(
    /** What is stored. */
    readonly data: StoredFile,
  ) {
    super();
  }

  // Read only when needed: a file attached with some of its variants may not have it
  private readonly original = $derived.by(() => this.data.variants.find(({ variant }) => variant === ORIGINAL)!);
  private readonly variants = $derived.by(() => this.data.variants.map((data) => createRemoteFileVariant(data)));

  readonly variant = {
    /** The variant with this name, or `undefined` if the file doesn't have it. */
    find: (identifier: Tiny.Thumbnail) => {
      return this.variants.find((variant) => variant.identifier === identifier);
    },
    /** The variant with this name; throws if the file doesn't have it. */
    named: (identifier: Tiny.Thumbnail) => {
      const variant = this.variant.find(identifier);
      if (!variant) {
        throw new Error(`Variant '${identifier}' not found`);
      }
      return variant;
    },
  };

  readonly id = $derived.by(() => this.data.id);
  /** Its name, with the extension. */
  readonly name = $derived.by(() => this.original.filename);
  /** Its name, without the extension. */
  readonly basename = $derived(basename(this.name));
  readonly contentType = $derived.by(() => this.original.contentType);
  /** The original's, in bytes. */
  // Only a lazy thumbnail has no size yet, never an original
  readonly size = $derived.by(() => this.original.size!);
  readonly isImage = $derived(isImageType(this.contentType));
  /** Where its preview is served, the variant `thumbnails.ts` names, or the original without one. */
  readonly url: ResolvedPathname | undefined = $derived.by(() => {
    const variant = this.variant.find(preview) ?? this.variant.find(ORIGINAL);
    return variant?.url;
  });

  private readonly [noCloneTag] = true;
  private get [hashCodeTag]() {
    return `remote-file-${this.id}`;
  }
}

const createRemoteFile = (data: StoredFile) => {
  return new RemoteFile(data);
};

/** A file picked in the browser, and not uploaded yet. */
export class LocalFile extends Model {
  protected readonly meta = this.defineMeta({ serialized: ['name'] });

  readonly type = 'local';
  /** Only a remote file has it. */
  readonly data = undefined;

  constructor(
    /** The file itself, for `files.upload()`. */
    readonly file: File,
  ) {
    super();
  }

  readonly variant = {
    /** The file itself, whichever variant is asked for: it has no thumbnails yet. */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    named: (identifier: Tiny.Thumbnail) => {
      return { url: this.url };
    },
  };

  /** Its name, with the extension. */
  readonly name = $derived.by(() => this.file.name);
  /** Its name, without the extension. */
  readonly basename = $derived(basename(this.name));
  readonly contentType = $derived.by(() => this.file.type);
  /** In bytes. */
  readonly size = $derived.by(() => this.file.size);
  readonly isImage = $derived(isImageType(this.contentType));
  /** An object URL, which only this page can show. */
  readonly url = $derived.by(() => URL.createObjectURL(this.file));

  private readonly [noCloneTag] = true;
}

const createLocalFile = (file: File) => {
  return new LocalFile(file);
};

/** A file, uploaded or not, as file fields edit it. */
export type UniversalFile = LocalFile | RemoteFile;

const asRemoteFile = (data: StoredFile | undefined) => {
  if (data) {
    return createRemoteFile(data);
  }
};

/** A row with an image, such as one of a gallery's files with its `file` attached. */
export type ImageRow = {
  id: string;
  file: StoredFile | undefined;
};

/** What `files.asImages()` takes besides the rows. */
export type ImagesOptions<T extends ImageRow> = {
  /** Those to use, where a file has them. Name ones that show the same, not a cropped one beside a whole one. */
  thumbnails: Tiny.Thumbnail[];
  /** What a row's image shows, for screen readers. */
  alt: (row: T) => string;
};

/** A row's image, as `files.asImages()` makes it. */
export type RowImage<T extends ImageRow> = {
  /** The row's. */
  id: string;
  /** What it shows, for screen readers. */
  alt: string;
  /** Its thumbnails, narrowest first, for the browser to choose from. */
  sources: ({ url: ResolvedPathname } & Size)[];
  /** The row it's of. */
  row: T;
};

const asImages = <T extends ImageRow>(rows: T[], { thumbnails, alt }: ImagesOptions<T>) => {
  return rows.flatMap((row) => {
    const remote = asRemoteFile(row.file);
    const sources = thumbnails
      .flatMap((thumbnail) => {
        const variant = remote?.variant.find(thumbnail);
        return variant?.dimensions ? { url: variant.url, ...variant.dimensions } : [];
      })
      .sort((a, b) => a.width - b.width);
    return sources.length ? { id: row.id, alt: alt(row), sources, row } : [];
  });
};

/** What `files.pick` asks for. */
export type PickFilesOptions = {
  /** Whether more than one can be picked. */
  multiple?: boolean;
  /** The types of files that can be picked, such as `images` from `@ampatspell/tiny/utils/utils`; any if left out. */
  accept?: string[];
};

/** The files that were picked. */
export type Picked = {
  status: 'picked';
  models: LocalFile[];
};

/** Nothing was picked. */
export type Cancelled = {
  status: 'cancelled';
};

const pickFiles = (opts: PickFilesOptions) => {
  const deferred = defer<Picked | Cancelled>();

  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = opts.multiple ?? false;
  if (opts.accept) {
    input.accept = opts.accept.join(', ');
  }

  const change = () => {
    const arr = [...(input.files ?? [])];
    const models = arr.map((file) => createLocalFile(file));
    deferred.resolve({ status: 'picked', models });
    input.value = '';
  };

  const cancel = () => {
    deferred.resolve({ status: 'cancelled' });
  };

  input.addEventListener('change', change, { once: true });
  input.addEventListener('cancel', cancel, { once: true });
  input.click();

  return deferred.promise;
};

/** What `files.pick.file` asks for. */
export type PickFileOptions = Omit<PickFilesOptions, 'multiple'>;

const pickFile = async (opts: PickFileOptions) => {
  const result = await pickFiles(opts);
  if (result.status === 'picked') {
    const [model] = result.models;
    return model;
  }
};

const resolveVariant = (id: string, opts: { download?: boolean } = {}): ResolvedPathname => {
  const url = resolve('/_public/files/[id]', { id });
  if (opts.download) {
    return `${url}?download` as ResolvedPathname;
  }
  return url;
};

const uploadFile = async (file: File) => {
  const response = await fetch(resolve('/_public/files'), {
    method: 'POST',
    headers: {
      'content-type': file.type || 'application/octet-stream',
      'x-filename': encodeURIComponent(file.name),
    },
    body: file,
  });
  if (!response.ok) {
    throw new Error(`Uploading "${file.name}" failed: ${response.status} ${response.statusText}`);
  }
  return (await response.json()) as StoredFile;
};

/** What `files` does. */
export type Files = {
  /** Uploads a file to the backend's `_public/files` route, its bytes as they are; resolves with it stored, and its variants. */
  upload: (file: File) => Promise<StoredFile>;
  /** A stored file, for its URLs and thumbnails. */
  asRemote: (data: StoredFile | undefined) => RemoteFile | undefined;
  /**
   * The images of `rows`, for `@ampatspell/tiny-images`'s carousel. A row whose file has none of the thumbnails is left
   * out.
   */
  asImages: <T extends ImageRow>(rows: T[], options: ImagesOptions<T>) => RowImage<T>[];
  /** A stored file, for a file field to edit: a picked one can take its place. */
  asUniversal: (data: StoredFile | undefined) => UniversalFile | undefined;
  create: {
    /** A file the browser has, such as a dropped one, as picking it makes it. */
    local: (options: { file: File }) => LocalFile;
    /** As `asRemote()`, for a file there is. */
    remote: (data: StoredFile) => RemoteFile;
  };
  pick: {
    /** Asks for a file: `undefined` if none was picked. */
    file: (options: PickFileOptions) => Promise<LocalFile | undefined>;
    /** Asks for files: more than one can be picked, unless `multiple` is `false`. */
    files: (options: PickFilesOptions) => Promise<Picked | Cancelled>;
  };
  /**
   * The URL of a file's variant by the variant's `id`, served by the backend's `_public/files/[id]` route; with
   * `download`, one that downloads it instead of showing it.
   */
  resolve: (id: string, options?: { download?: boolean }) => ResolvedPathname;
};

/**
 * Files in the browser: `upload()` sends one to the server, `pick` asks for some, and `asUniversal()`, `asRemote()` and
 * `asImages()` turn stored ones into what fields and components take.
 */
export const files: Files = {
  upload: uploadFile,
  asRemote: asRemoteFile,
  asImages,
  asUniversal: asRemoteFile,
  create: {
    local: ({ file }) => createLocalFile(file),
    remote: (data) => createRemoteFile(data),
  },
  pick: {
    file: pickFile,
    files: (opts) => pickFiles({ multiple: true, ...opts }),
  },
  resolve: resolveVariant,
};
