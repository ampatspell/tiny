// No Node modules: the browser loads it too, as `@ampatspell/tiny-server/password-length`

/** The fewest and the most characters a new password can have. Those set before are still signed in with. */
export const passwordLength = { min: 4, max: 250 } as const;
