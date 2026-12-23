import { noCloneTag } from './utils/clone';
import { hashCodeTag } from './utils/equals';
import { getter, options, type OptionsInput } from './utils/options.svelte.ts';
import { defer } from './utils/promise';
import { basename as _basename } from './utils/string';
import type { Size } from './utils/utils';
import type { ResolvedPathname } from '$app/types';
import { preview } from 'virtual:tiny/thumbnails';
import { resolve } from '$app/paths';
import type { FileVariant, StoredFile } from '@ampatspell/tiny-server';

const createRemoteVariant = (
  _opts: OptionsInput<{
    data: FileVariant;
  }>,
) => {
  const opts = options(_opts);
  const data = $derived(opts.data);

  const identifier = $derived(data.variant);
  const contentType = $derived(data.contentType);
  const size = $derived(data.size);

  const dimensions = $derived.by(() => {
    const { width, height } = data;
    if (width && height) {
      return { width, height };
    }
  });

  const url = $derived(resolveVariant(data.id));

  return options({
    identifier: getter(() => identifier),
    contentType: getter(() => contentType),
    size: getter(() => size),
    dimensions: getter(() => dimensions),
    url: getter(() => url),
  });
};

const createIsImage = (contentType: string) => {
  return contentType.startsWith('image/');
};

/** @internal */
export const ORIGINAL = 'original';

const createRemoteFile = (data: StoredFile) => {
  const id = $derived(data.id);
  const original = $derived(data.variants.find((variant) => variant.variant === 'original')!);
  const name = $derived(original.filename);
  const basename = $derived(_basename(name));

  const variants = $derived.by(() => {
    return data.variants.map((data) => {
      return createRemoteVariant({ data });
    });
  });

  const named = (identifier: Tiny.Thumbnail, optional = false) => {
    const variant = variants.find((variant) => variant.identifier === identifier);
    if (!variant && !optional) {
      throw new Error(`Variant '${identifier}' not found`);
    }
    return variant;
  };

  const variant = {
    named,
  };

  const contentType = $derived(original.contentType);
  // Only a lazy thumbnail has no size yet, never an original
  const size = $derived(original.size!);
  const isImage = $derived(createIsImage(contentType));

  // The app's preview variant (`thumbnails.ts`), or the original where there is none (e.g. not an image)
  const url = $derived.by(() => {
    const variant = named(preview, true) ?? named(ORIGINAL, true);
    return variant?.url;
  });

  const hashCode = $derived(`remote-file-${id}`);

  return options(
    {
      type: 'remote' as const,
      data,
      file: undefined,
      variant,
      id: getter(() => id),
      name: getter(() => name),
      basename: getter(() => basename),
      contentType: getter(() => contentType),
      size: getter(() => size),
      isImage: getter(() => isImage),
      url: getter(() => url),
      [hashCodeTag]: getter(() => hashCode),
      [noCloneTag]: true,
    },
    {
      name: 'RemoteFile',
      serialized: ['id', 'name', 'contentType'],
    },
  );
};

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

/**
 * The images of `rows`, for `@ampatspell/tiny-images`'s carousel: each with its thumbnails, for the browser to choose
 * from, and the `row` it's of. A row whose file has none of the thumbnails is left out.
 */
const asImages = <T extends ImageRow>(rows: T[], { thumbnails, alt }: ImagesOptions<T>) => {
  return rows.flatMap((row) => {
    const remote = asRemoteFile(row.file);
    const sources = thumbnails
      .flatMap((thumbnail) => {
        const variant = remote?.variant.named(thumbnail, true);
        return variant?.dimensions ? { url: variant.url, ...variant.dimensions } : [];
      })
      .sort((a, b) => a.width - b.width);
    return sources.length ? { id: row.id, alt: alt(row), sources, row } : [];
  });
};

const asUniversalFile = (data: StoredFile | undefined) => {
  const file = asRemoteFile(data);
  if (file) {
    return file as UniversalFile;
  }
};

/** @internal */
export type CreateLocalFileOptions = { file: File };

const createLocalFile = ({ file }: CreateLocalFileOptions) => {
  const name = file.name;
  const basename = _basename(name);
  const contentType = file.type;
  const size = file.size;

  const url = $derived(URL.createObjectURL(file));
  const isImage = $derived(createIsImage(contentType));

  const variant = {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    named: (identifier: Tiny.Thumbnail) => {
      return options({
        url: getter(() => url),
      });
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    forSize: (size: Size | undefined) => {
      return options({
        url: getter(() => url),
      });
    },
  };

  return options(
    {
      type: 'local' as const,
      file,
      data: undefined,
      variant,
      name,
      basename,
      contentType,
      size,
      url: getter(() => url),
      isImage: getter(() => isImage),
      [noCloneTag]: true,
    },
    {
      name: 'LocalFile',
      serialized: ['name', 'contentType'],
    },
  );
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

const pickFiles = (opts: PickFilesOptions): Promise<Picked | Cancelled> => {
  const deferred = defer<Picked | Cancelled>();

  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = opts.multiple ?? false;
  if (opts.accept) {
    input.accept = opts.accept.join(', ');
  }

  const change = () => {
    const arr = [...(input.files ?? [])];
    const models = arr.map((file) => createLocalFile({ file }));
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

/**
 * A file on the server, as `files.asRemote()` makes it from what is stored: its `url`, `name`, `size` and
 * `contentType`, and its thumbnails, by `variant.named()`.
 */
export type RemoteFile = ReturnType<typeof createRemoteFile>;
/**
 * A file picked in the browser, and not uploaded yet: its `url`, which only this page can show, its `name`, `size` and
 * `contentType`, and the `file` itself, for `files.upload()`.
 */
export type LocalFile = ReturnType<typeof createLocalFile>;
/** A file, uploaded or not, as file fields edit it: both have a `url`, a `name` and `isImage`. */
export type UniversalFile = LocalFile | RemoteFile;

/**
 * The URL of a file's variant, served by the backend's `_public/files/[id]` route; with `download`, one that downloads it
 * instead of showing it.
 */
const resolveVariant = (id: string, opts: { download?: boolean } = {}): ResolvedPathname => {
  const url = resolve('/_public/files/[id]', { id });
  if (opts.download) {
    return `${url}?download` as ResolvedPathname;
  }
  return url;
};

/** Uploads `file` to the backend's `_public/files` route, its bytes as they are; resolves with it stored, and its variants. */
const uploadFile = async (file: File): Promise<StoredFile> => {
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

/**
 * Files in the browser: `upload()` sends one to the server, `pick` asks for some, and `asUniversal()`, `asRemote()` and
 * `asImages()` turn stored ones into what fields and components take.
 */
export const files = options(
  {
    upload: uploadFile,
    asRemote: asRemoteFile,
    asImages,
    asUniversal: asUniversalFile,
    create: {
      local: createLocalFile,
      remote: createRemoteFile,
    },
    pick: {
      file: pickFile,
      files: (opts: PickFilesOptions) => pickFiles({ multiple: true, ...opts }),
    },
    resolve: resolveVariant,
  },
  { name: 'Files' },
);

/** @internal */
export type Files = typeof files;
