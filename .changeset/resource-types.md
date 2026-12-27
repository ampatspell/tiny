---
'@ampatspell/tiny': minor
---

`ListResource` and `SingleResource`, from `@ampatspell/tiny/resources/define`, take no type parameters.

The type parameters of the other types there have no defaults, except those of `ListResourceOptions`, `SingleResourceOptions` and `AnyResourceEditor`: it's `ResourceDefaults<Gallery>`, never `ResourceDefaults` alone.
