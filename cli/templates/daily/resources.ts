import { defineResources, list } from '@ampatspell/tiny/resources/define';
import { asAction } from '@ampatspell/tiny/utils/action.svelte';
import { resolve } from '$app/paths';
import TablerSun from '@ampatspell/tiny/icons/tabler--sun.svelte';
import { __Name__ItemEdit } from './resources/__name__/__name__.svelte';
import { get__Name__, get__Name__Item } from './resources/__name__/__name__.remote';
import __Name__ListItem from './resources/__name__/item.svelte';

export default defineResources(() => ({
  __name__: list({
    icon: TablerSun,
    frontend: asAction(resolve('/__name__')),
    list: {
      load: get__Name__,
      item: {
        component: __Name__ListItem,
      },
    },
    edit: {
      load: get__Name__Item,
      editor: __Name__ItemEdit,
      defaults: {
        number: 0,
        date: '',
        caption: '',
        fileId: null,
        file: undefined,
      },
    },
  }),
}));
