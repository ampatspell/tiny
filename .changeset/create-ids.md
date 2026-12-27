---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
'@ampatspell/tiny-cli': minor
---

Breaking: a new item's id is made in the browser. An editor's `create` is given it, `create(id)`, and returns nothing: the remote function takes it as `IdSchema`, from `utils/schema`, and stores the item with it. `assertNewId(table, id)`, from `server`, first checks that it isn't used: pressing "Add" again after the network went down now says that the item was already added, instead of adding it twice or saying that its permalink is taken. An editor's `id` is always set, and its `isNew` says whether the item is yet to be created, so `ResourceEditorData` is gone: a `transform` takes the loader's data. `createId` moved from `server` to `utils/id`, for the browser too, and `addUser` takes an `id`.
