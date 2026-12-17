// No Node modules: the browser loads it too, as `@ampatspell/tiny-server/users/validation`

/** The most characters an email can have. */
export const maxEmailLength = 254;

/** Just the shape: something at a domain with a dot, so that no real address is turned down. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Why `email` can't be a user's, or `undefined` if it can: it looks like one, `maxEmailLength` at most, with no
 * whitespace. Not whether it's theirs, or anyone's.
 */
export const validateEmail = (email: string) => {
  if (email.length > maxEmailLength) {
    return `Should be at most ${maxEmailLength} characters`;
  }
  if (!EMAIL.test(email)) {
    return 'Should be an email';
  }
};

/** The fewest and the most characters a new password can have. Those set before are still signed in with. */
export const passwordLength = { min: 4, max: 250 } as const;

/**
 * Why `password` can't be a new one, or `undefined` if it can: it's as long as `passwordLength` says, with no whitespace
 * at either end.
 */
export const validatePassword = (password: string) => {
  const { min, max } = passwordLength;
  if (password.length < min || password.length > max) {
    return `Should be ${min} to ${max} characters`;
  }
  if (password !== password.trim()) {
    return 'Should not start or end with whitespace';
  }
};
