---
"webpack-cli": patch
---

fix: resolve nested `extends` of every extended configuration and never mutate loaded configurations, so options from a shared base, such as `devServer.host`, are no longer lost
