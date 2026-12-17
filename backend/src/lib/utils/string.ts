import slug from 'slug';
import { sentenceCase } from 'text-sentence-case';
import { isTruthy } from './array.ts';

export { sentenceCase, slug };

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

export const capitalize = (string: string) => {
  const first = string.charAt(0).toUpperCase();
  const rest = string.slice(1).toLowerCase();
  return `${first}${rest}`;
};

export const pluralize = (value: number, singular: string, plural: string) => {
  if (value === 1) {
    return singular;
  }
  return plural;
};

/** A control's name for screen readers: its label, such as a field's, and its value, as in `Status: Draft`. */
export const withValue = (label: string | undefined, value: string | undefined) => {
  return [label, value || 'None'].filter(isTruthy).join(': ');
};

const aeiou = ['a', 'e', 'i', 'o', 'u'];

export const aan = (string: string) => {
  const an = aeiou.includes(string.toLowerCase()[0]);
  return an ? 'an' : 'a';
};

export const basename = (string: string) => {
  const idx = string.indexOf('.');
  if (idx !== -1) {
    return string.substring(0, idx);
  }
  return string;
};
