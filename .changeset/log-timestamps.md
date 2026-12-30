---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
'@ampatspell/tiny-vite': minor
---

Each message tiny logs on the server starts with the time: the local time with its offset, `2026-12-29 15:29:04+02:00 [tiny] …`, or without one the time in the app's time zone set with `tiny({ timezone: 'Europe/Riga' })` in the Vite config. In dev, the local time has no offset either. With a time zone that doesn't exist, the app doesn't build, or start in dev.
