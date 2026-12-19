---
"webpack-cli": patch
---

fix: resolve a relative `extends` from the configuration that declares it instead of from the working directory, so a configuration in a subdirectory extends the files next to it
