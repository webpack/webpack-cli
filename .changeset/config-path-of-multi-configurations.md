---
"webpack-cli": patch
---

fix: track the config path of every configuration exported as an array from a file passed with `--config`, so `configtest` validates the file, the filesystem cache depends on it and `--merge` keeps it
