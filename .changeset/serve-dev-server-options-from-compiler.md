---
"webpack-cli": patch
---

fix(serve): read dev server options from the created compiler, so options set by plugins are respected, and don't start another dev server when `plugins` already contains a webpack-dev-server
