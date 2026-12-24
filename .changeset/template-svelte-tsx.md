---
"create-webpack-app": patch
---

Don't resolve `.tsx` files in the Svelte template, which has no loader for them.
