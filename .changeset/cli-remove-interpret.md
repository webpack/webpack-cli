---
"webpack-cli": major
---

Remove `interpret`, `rechoir` and the `--disable-interpret` option. Node.js loads configuration files, and other formats need a loader registered by you, e.g. `NODE_OPTIONS="--require=ts-node/register"`. See the [migration guide](https://github.com/webpack/webpack-cli/blob/main/MIGRATION.md#configuration-files).
