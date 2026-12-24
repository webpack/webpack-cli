# Migration guide

## `webpack-cli` 7 to 8

### Checklist

1. Update Node.js to 22.18.0 or greater.
2. Update `webpack` to 5.112.0 or greater, and `webpack-dev-server`, if you use it, to 6.2.0 or greater.
3. Run your build. If the configuration fails to load, see [Configuration files](#configuration-files).
4. Remove `--disable-interpret` from your scripts.
5. Check relative paths in [`extends`](#relative-paths-in-extends).

### Versions

| Package              | Version 7            | Version 8   |
| -------------------- | -------------------- | ----------- |
| Node.js              | `>=20.9.0`           | `>=22.18.0` |
| `webpack`            | `^5.101.0`           | `^5.112.0`  |
| `webpack-dev-server` | `^5.0.0 \|\| ^6.0.0` | `^6.2.0`    |

### Configuration files

`webpack-cli` no longer uses `interpret` and `rechoir`, which searched for an installed loader such as `ts-node`, `@babel/register` or `coffeescript`. It no longer searches for `tsx` either. Node.js loads the configuration.

| Configuration                                                   | What to do                                                       |
| --------------------------------------------------------------- | ---------------------------------------------------------------- |
| `.js`, `.mjs`, `.cjs`, `.json`                                  | Nothing                                                          |
| `.json5`, `.yaml`, `.yml`, `.toml`                              | Nothing                                                          |
| `.ts`, `.mts`, `.cts`                                           | Nothing, if Node.js supports the [syntax](#typescript)           |
| `.babel.js`, `.esbuild.js`, `.sucrase.js`, `.swc.js`, `.esm.js` | Nothing, if Node.js supports the syntax. Otherwise, use a loader |
| `.jsx`, `.tsx`                                                  | Rename to `.js` or `.ts` and remove JSX, or use a loader         |
| `.coffee`, `.litcoffee`, `.coffee.md`, `.mdx`                   | Convert to `.js`, or use a loader                                |

#### TypeScript

Node.js removes types, but doesn't compile TypeScript or read `tsconfig.json`. Change the syntax it doesn't support:

| Before                                      | After                                                  |
| ------------------------------------------- | ------------------------------------------------------ |
| `import { Configuration } from "webpack"`   | `import type { Configuration } from "webpack"`         |
| `import base from "./base"`                 | `import base from "./base.ts"`                         |
| `__dirname` in a file which uses `import`   | `import.meta.dirname`                                  |
| `enum Mode { Development = "development" }` | `const Mode = { Development: "development" } as const` |
| `import webpack = require("webpack")`       | `import webpack from "webpack"`                        |
| `export = config`                           | `export default config`                                |

In a CommonJS configuration, e.g. `.cts`, keep `__dirname` and use `require()` instead:

| Before                                | After                                |
| ------------------------------------- | ------------------------------------ |
| `import webpack = require("webpack")` | `const webpack = require("webpack")` |
| `import base = require("./base")`     | `const base = require("./base.cts")` |
| `export = config`                     | `module.exports = config`            |

`require()` doesn't import types, so replace `webpack.Configuration` with `Configuration` and add `import type { Configuration } from "webpack"`.

These options of `tsconfig.json` make TypeScript report most of it:

```json
{
  "compilerOptions": {
    "module": "preserve",
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "erasableSyntaxOnly": true,
    "verbatimModuleSyntax": true
  }
}
```

A CommonJS configuration with the `.ts` extension also needs `"moduleDetection": "force"`, otherwise TypeScript treats it as a script and its variables as global.

#### Keep using a loader

Register the loader which you already have using `NODE_OPTIONS`:

```bash
NODE_OPTIONS="--require=ts-node/register" npx webpack
NODE_OPTIONS="--import=tsx" npx webpack
NODE_OPTIONS="--require=@babel/register" npx webpack
NODE_OPTIONS="--require=coffeescript/register" npx webpack
```

- Node.js searches for the loader from the current working directory, not from the directory of the configuration.
- `@babel/register` compiles only `.js`, `.jsx`, `.es6`, `.es`, `.mjs` and `.cjs` files by default, and uses your Babel configuration.
- In `cmd.exe` on Windows, run `set NODE_OPTIONS=--import=tsx` before `npx webpack`.

#### `--disable-interpret`

The option is removed, because there is nothing to disable. `webpack-cli` fails with `Unknown option '--disable-interpret'` when it is used.

### Relative paths in `extends`

A relative path in `extends` is always resolved from the directory of the configuration which declares it. Version 7 searched in the current working directory first.

For `configs/webpack.config.js`, run as `npx webpack --config configs/webpack.config.js`:

```diff
 module.exports = {
-  extends: "./configs/base.js",
+  extends: "./base.js",
 };
```

The `--extends` option still uses the current working directory.

### Options which can only be disabled

`--performance`, `--node`, `--amd` and other options which can only be disabled are now unknown options. In version 7 they always failed with `Invalid value 'true'`. Use `--no-performance`, `--no-node` and `--no-amd`.

### Node.js API

`webpack-cli` is published as ECMAScript modules.

| Usage                                  | Version 7                 | Version 8                 |
| -------------------------------------- | ------------------------- | ------------------------- |
| `import WebpackCLI from "webpack-cli"` | `{ default: WebpackCLI }` | `WebpackCLI`              |
| `require("webpack-cli")`               | `{ default: WebpackCLI }` | `{ default: WebpackCLI }` |

```diff
 import WebpackCLI from "webpack-cli";

-const cli = new WebpackCLI.default();
+const cli = new WebpackCLI();
```

## `create-webpack-app` 2 to 3

- `create-webpack-app` requires Node.js `^22.22.2 || ^24.15.0 || >=26.0.0`.
- Generated projects require Node.js 22.18.0 or greater. Existing projects don't change.
