import type { Any } from './utils/utils';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Tiny {
    export type Thumbnail = Any;
  }
}

export type FileData = {
  id: string;
  name: string;
  variants: {
    id: string;
    identifier: Tiny.Thumbnail;
    contentType: string;
    width: number | null;
    height: number | null;
    size: number;
  }[];
};

export type VariantData = FileData['variants'][number];
