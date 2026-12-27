---
'@ampatspell/tiny-cli': minor
---

`tiny generate list` and `daily` name an item after the list, without its plural: `posts` has a `Post`, `getPost`, `createPost` and `PostEditor`, not a `PostsItem`, `getPostsItem` and so on. `--item` calls it something else, as in `tiny generate list people --item person`. A name that doesn't end as a plural keeps `Item`: `JournalItem`. What's already generated stays as it is. The list also exports its rows' type, `PostSummary`.
