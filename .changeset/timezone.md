---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

Breaking: the app's time zone is set with an environment variable, `TIMEZONE=Europe/Riga`, and `tiny({ timezone })` is gone. It's read as the app starts, in dev from `.env` too. With one that doesn't exist, the app doesn't start, and the error names it.
