import { defineResources } from '@ampatspell/tiny/resources/define';
import { emails } from '@ampatspell/tiny/resources/defined/emails/emails';

export default defineResources(() => ({
  emails: emails(),
}));
