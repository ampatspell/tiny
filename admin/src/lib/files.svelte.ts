import { createContext } from 'svelte';
import { sortedBy } from './utils/array';
import { noCloneTag } from './utils/clone';
import { hashCodeTag } from './utils/equals';
import { getter, options, type OptionsInput } from './utils/options.svelte.ts';
import { defer } from './utils/promise';
import { basename as _basename } from './utils/string';
import type { Size } from './utils/utils';
import { useTiny } from './context.svelte.ts';
import type { FileData, VariantData } from './index';

export { hashCodeTag, noCloneTag };

const createRemoteVariant = (
  _opts: OptionsInput<{
    data: VariantData;
    id: string;
    files: FilesContext;
  }>,
) => {
  const opts = options(_opts);
  const data = $derived(opts.data);

  const identifier = $derived(data.identifier);
  const contentType = $derived(data.contentType);
  const size = $derived(data.size);

  const dimensions = $derived.by(() => {
    const { width, height } = data;
    if (width && height) {
      return { width, height };
    }
  });

  const url = $derived(opts.files.resolve({ id: opts.id, variant: identifier }));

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

const createRemoteFile = (opts: { data: FileData; files: FilesContext }) => {
  const { data, files } = opts;
  const id = $derived(data.id);
  const name = $derived(data.name);
  const basename = $derived(_basename(data.name));

  const variants = $derived.by(() => {
    return data.variants.map((data) => {
      return createRemoteVariant({
        data,
        id,
        files,
      });
    });
  });

  const variantByName = (identifier: Tiny.Thumbnail) => {
    const variant = variants.find((variant) => variant.identifier === identifier);
    if (variant) {
      return variant;
    }
    throw new Error(`Variant '${identifier}' not found`);
  };

  const variantForSize = (size: Size | undefined) => {
    if (size) {
      const sorted = sortedBy(
        variants.filter((variant) => {
          const dimensions = variant.dimensions;
          if (dimensions) {
            return dimensions.width >= size.width && dimensions.height >= size.height;
          }
        }),
        {
          value: (variant) => {
            return variant.dimensions!.width * variant.dimensions!.height;
          },
          direction: 'asc',
        },
      );

      return sorted[0] ?? original;
    }
  };

  const variant = {
    named: variantByName,
    forSize: variantForSize,
  };

  const original = $derived(variant.named('original'));
  const contentType = $derived(original.contentType);
  const size = $derived(original.size);
  const isImage = $derived(createIsImage(contentType));

  const url = $derived.by(() => {
    const identifier = isImage ? '1024x1024' : 'original';
    return variant.named(identifier).url;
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

const asRemoteFile = ({ data, files }: { data: FileData | undefined; files: FilesContext }) => {
  if (data) {
    return createRemoteFile({ data, files });
  }
};

const asUniversalFile = (...args: Parameters<typeof asRemoteFile>) => {
  const file = asRemoteFile(...args);
  if (file) {
    return file as UniversalFile;
  }
};

export type CreateLocalFileOptions = { file: File };

const createLocalFile = ({ data }: { data: CreateLocalFileOptions; files: FilesContext }) => {
  const file = data.file;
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

export type PickFilesOptions = {
  multiple?: boolean;
  accept?: string[];
};

export type Picked = {
  status: 'picked';
  models: LocalFile[];
};

export type Cancelled = {
  status: 'cancelled';
};

const pickFiles = (opts: PickFilesOptions & { files: FilesContext }): Promise<Picked | Cancelled> => {
  const deferred = defer<Picked | Cancelled>();
  const files = opts.files;

  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = opts.multiple ?? false;
  if (opts.accept) {
    input.accept = opts.accept.join(', ');
  }

  const change = () => {
    const arr = [...(input.files ?? [])];
    const models = arr.map((file) => createLocalFile({ data: { file }, files }));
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

export type PickFileOptions = Omit<PickFilesOptions, 'multiple'>;

const pickFile = async (opts: PickFileOptions & { files: FilesContext }) => {
  const result = await pickFiles(opts);
  if (result.status === 'picked') {
    const [model] = result.models;
    return model;
  }
};

export type RemoteFile = ReturnType<typeof createRemoteFile>;
export type LocalFile = ReturnType<typeof createLocalFile>;
export type UniversalFile = LocalFile | RemoteFile;

const createFiles = () => {
  const tiny = useTiny();

  const files = options(
    {
      asRemote: (data: FileData | undefined) => asRemoteFile({ data, files }),
      asUniversal: (data: FileData | undefined) => asUniversalFile({ data, files }),
      create: {
        local: (data: CreateLocalFileOptions) => createLocalFile({ data, files }),
        remote: (data: FileData) => createRemoteFile({ data, files }),
      },
      pick: {
        file: (opts: PickFileOptions) => pickFile({ ...opts, files }),
        files: (opts: PickFilesOptions) => pickFiles({ multiple: true, ...opts, files }),
      },
      resolve: (...args: Parameters<(typeof tiny)['files']['resolve']>) => tiny.files.resolve(...args),
    },
    { name: 'Files' },
  );
  return files;
};

export type FilesContext = ReturnType<typeof createFiles>;

const [get, set] = createContext<FilesContext>();

export const setFiles = () => {
  return set(createFiles());
};
export const useFiles = () => {
  return get();
};
