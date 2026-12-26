import dedent from 'dedent';
import slug from 'slug';
import { sentenceCase } from 'text-sentence-case';
import { isTruthy } from './array.ts';

export { dedent, sentenceCase, slug };

/** @internal */
export const widow = (text: string) => {
  if (text === ' ') {
    return text;
  }
  text = text.trim();
  if (text.length === 0) {
    return text;
  }
  const words = text.split(' ');
  if (words.length === 1) {
    return words[0]!;
  }

  const last = words.pop();
  const start = words.join(' ').trim();
  return `${start}\u00A0${last}`;
};

/**
 * A control's name for screen readers: its label, such as a field's, and its value, as in `Status: Draft`.
 *
 * @internal
 */
export const withValue = (label: string | undefined, value: string | undefined) => {
  return [label, value || 'None'].filter(isTruthy).join(': ');
};

const aeiou = ['a', 'e', 'i', 'o', 'u'];

/** @internal */
export const aan = (string: string) => {
  const an = aeiou.includes(string.toLowerCase()[0]);
  return an ? 'an' : 'a';
};

/** @internal */
export const basename = (string: string) => {
  const idx = string.indexOf('.');
  if (idx !== -1) {
    return string.substring(0, idx);
  }
  return string;
};
