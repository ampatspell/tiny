---
'@ampatspell/tiny-vite': patch
---

Import the backend's lib in its routes with the same `?v=` query as the app's root layout, so a backend installed from
npm doesn't load two copies of each module (`useGuard` failed with a missing context after signing in)
