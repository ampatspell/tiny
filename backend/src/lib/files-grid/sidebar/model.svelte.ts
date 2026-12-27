import * as v from 'valibot';
import { compact } from '../../media-queries.ts';
import { usePreview } from '../../preview/model.svelte.ts';
import { createLocalStorage } from '../../utils/local-storage.svelte.ts';
import { Model } from '../../utils/models.ts';

const StoredSchema = v.object({
  isPinned: v.boolean(),
});

/** Whether a files grid's sidebar is beside the files or opens over them: the same for all grids, and kept across reloads. */
class FilesGridSidebar extends Model {
  private readonly preview = usePreview();
  private readonly storage = createLocalStorage('tiny:backend:files-grid', StoredSchema, { isPinned: true });

  readonly isPinned = $derived(this.storage.current.isPinned);

  /** Whether there's room for it beside the files: not on a narrow screen, nor beside the preview. */
  readonly hasRoom = $derived(!compact.current && !this.preview.isOpen);

  /** Whether it opens over the files. */
  readonly isCompact = $derived(!this.hasRoom || !this.isPinned);

  readonly toggle = () => {
    this.storage.current = { isPinned: !this.isPinned };
  };
}

/** Creates a `FilesGridSidebar`, as its component is made: it reads the preview's context. */
export const useFilesGridSidebar = () => {
  return new FilesGridSidebar();
};

export type { FilesGridSidebar };
