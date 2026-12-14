import { defineResources, list } from '@ampatspell/tiny/resources/define';
import TablerSun from '@ampatspell/tiny/icons/tabler--sun.svelte';
import { __Name__ItemEdit, __Name__List } from './resources/__name__/__name__.svelte';
import { get__Name__, get__Name__Item } from './resources/__name__/__name__.remote';

export default defineResources(() => ({
  __name__: list({
    icon: TablerSun,
    list: {
      load: get__Name__,
      model: __Name__List,
    },
    edit: {
      load: get__Name__Item,
      model: __Name__ItemEdit,
    },
  }),
}));
