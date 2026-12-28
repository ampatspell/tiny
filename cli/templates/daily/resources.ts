import { defineResources, list } from '@ampatspell/tiny/resources/define';
import TablerCalendar from '@ampatspell/tiny/icons/tabler--calendar.svelte';
import { __Item__Editor, __Name__List } from './resources/__name__/__name__.svelte';
import { get__Name__, get__Item__ } from './resources/__name__/__name__.remote';

export default defineResources(() => ({
  __name__: list({
    icon: TablerCalendar,
    list: {
      load: get__Name__,
      model: __Name__List,
    },
    edit: {
      load: get__Item__,
      model: __Item__Editor,
    },
  }),
}));
