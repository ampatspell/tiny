import { defineResources, single } from '@ampatspell/tiny/resources/define';
import LucideCat from '@ampatspell/tiny/icons/lucide--cat.svelte';
import { __Name__Editor } from './resources/__name__/__name__.svelte';
import { get__Name__ } from './resources/__name__/__name__.remote';

export default defineResources(() => ({
  __name__: single({
    icon: LucideCat,
    edit: {
      load: get__Name__,
      model: __Name__Editor,
    },
  }),
}));
