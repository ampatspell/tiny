import { defineResources, list } from '@ampatspell/tiny/resources/define';
import LucideCat from '@ampatspell/tiny/icons/lucide--cat.svelte';
import { __Name__ItemEdit } from './resources/__name__/__name__.svelte';
import { get__Name__, get__Name__Item } from './resources/__name__/__name__.remote';

export default defineResources(() => ({
  __name__: list({
    icon: LucideCat,
    list: {
      load: get__Name__,
    },
    edit: {
      load: get__Name__Item,
      editor: __Name__ItemEdit,
      defaults: {},
    },
  }),
}));
