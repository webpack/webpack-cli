---
"webpack-cli": patch
---

Fail with a clear error when `--config` points at a directory. The path used to fall through to `require()`, which resolved `<directory>/index.js`, ran it, and then built with an empty configuration and exited 0.
