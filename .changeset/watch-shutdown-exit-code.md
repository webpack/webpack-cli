---
"webpack-cli": patch
---

fix: keep the failure exit code when `webpack watch` is stopped by a signal or by the end of `stdin`, and close the compiler when `stdin` ends with `--watch-options-stdin`, so shutdown hooks run and the filesystem cache is saved
