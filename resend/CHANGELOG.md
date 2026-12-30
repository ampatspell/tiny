# @ampatspell/tiny-resend

## 0.53.0

### Minor Changes

- f85a285: The package comes with its `CHANGELOG.md`.

## 0.52.0

No changes in this release.

## 0.51.0

No changes in this release.

## 0.50.0

No changes in this release.

## 0.49.0

No changes in this release.

## 0.48.0

No changes in this release.

## 0.47.0

No changes in this release.

## 0.46.0

No changes in this release.

## 0.45.0

No changes in this release.

## 0.44.0

No changes in this release.

## 0.43.0

No changes in this release.

## 0.42.0

No changes in this release.

## 0.41.0

No changes in this release.

## 0.40.0

No changes in this release.

## 0.39.0

No changes in this release.

## 0.38.0

No changes in this release.

## 0.37.0

### Minor Changes

- f8f74bc: Move Resend into its own package, `@ampatspell/tiny-resend`: `deliverWithResend()` is imported from it, not from `@ampatspell/tiny/server/resend`, and is `undefined` without an `apiKey` or a `from`, leaving `sendEmail()` to log in dev. `tiny generate bootstrap` installs it.
