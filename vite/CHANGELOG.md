# @ampatspell/tiny-vite

## 0.26.0

No changes in this release.

## 0.25.0

No changes in this release.

## 0.24.3

### Patch Changes

- cc85908: Import the backend's lib in its routes with the same `?v=` query as the app's root layout, so a backend installed from
  npm doesn't load two copies of each module (`useGuard` failed with a missing context after signing in)

## 0.24.2

No changes in this release.

## 0.24.1

### Patch Changes

- 4918846: Pre-bundle the backend's browser dependencies, so an app that installs `@ampatspell/tiny` from npm no longer fails on `/_admin` with "deepmerge does not provide an export named 'default'"

## 0.24.0

No changes in this release.

## 0.23.0

### Minor Changes

- 2fb9c05: Complete rewrite
