import dedent from 'dedent';
import slug from 'slug';
import { sentenceCase } from 'text-sentence-case';
import { isTruthy } from './array.ts';

export { dedent, sentenceCase, slug };

/** `text` with a non-breaking space before its last word, which then doesn't wrap onto a line of its own. */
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

/** `text` with its first letter in upper case, and the rest as it is, which `sentenceCase()` changes. */
export const capitalize = (text: string) => {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
};

/**
 * A control's name for screen readers: its label, such as a field's, and its value, as in `Status: Draft`, or
 * `Status: None` without one.
 */
export const withValue = (label: string | undefined, value: string | undefined) => {
  return [label, value || 'None'].filter(isTruthy).join(': ');
};

/** `singular` if `value` is 1, and otherwise `plural`: `pluralize(count, 'image', 'images')`. */
export const pluralize = (value: number, singular: string, plural: string) => {
  if (value === 1) {
    return singular;
  }
  return plural;
};

const aeiou = ['a', 'e', 'i', 'o', 'u'];

/** The article that goes before `string`, by its first letter: `an` before a vowel, and otherwise `a`. */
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
