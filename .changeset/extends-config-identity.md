---
"webpack-cli": patch
---

fix: apply a base configuration reached through a symlink only once, keep ESM configurations extended by `file:` URLs with different queries, and don't add the CLI plugin again to `plugins` or `cache.buildDependencies` shared by several configurations, e.g. by extending the same base, which made builds of many configurations much slower
