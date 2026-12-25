# Change Log

## 3.0.0

### Major Changes

- The supported Node.js versions are `^22.22.2 || ^24.15.0 || >=26.0.0`, which `@inquirer/*` 7 requires. (by [@alexander-akait](https://github.com/alexander-akait) in [#4936](https://github.com/webpack/webpack-cli/pull/4936))

- Generated projects require Node.js 22.18.0 or greater. TypeScript projects always get the latest `typescript`, and `ts-loader` where it is used, without `tsx`. (by [@alexander-akait](https://github.com/alexander-akait) in [#4932](https://github.com/webpack/webpack-cli/pull/4932))

### Patch Changes

- Updated `commander` to version 15. (by [@alexander-akait](https://github.com/alexander-akait) in [#4933](https://github.com/webpack/webpack-cli/pull/4933))

- Replace `colorette` with `styleText` from `node:util`. (by [@alexander-akait](https://github.com/alexander-akait) in [#4936](https://github.com/webpack/webpack-cli/pull/4936))

- Don't ask about a conflict when an existing file already has the same content. (by [@alexander-akait](https://github.com/alexander-akait) in [#4944](https://github.com/webpack/webpack-cli/pull/4944))

- Don't resolve `.tsx` files in the Svelte template, which has no loader for them. (by [@alexander-akait](https://github.com/alexander-akait) in [#4932](https://github.com/webpack/webpack-cli/pull/4932))

## 2.2.3

### Patch Changes

- Fix the generated projects: `npm run serve` no longer crashes, application routes survive a reload, TypeScript projects type check and load `webpack.config.ts` on every supported Node.js version, and the loader and plugin templates build and pass their tests. (by [@alexander-akait](https://github.com/alexander-akait) in [#4931](https://github.com/webpack/webpack-cli/pull/4931))

- Install TypeScript 7 and `ts-loader@10` in TypeScript projects, or TypeScript 6 and `ts-loader@9` on Node.js below 22.12, because mixing them failed the installation. (by [@alexander-akait](https://github.com/alexander-akait) in [#4927](https://github.com/webpack/webpack-cli/pull/4927))

## 2.2.2

### Patch Changes

- chore: update dependencies, allow `@bomb.sh/tab@0.0.23`, replace the `cross-spawn` dependency of `create-webpack-app` with Node.js built-ins (by [@alexander-akait](https://github.com/alexander-akait) in [#4915](https://github.com/webpack/webpack-cli/pull/4915))

## 2.2.1

### Patch Changes

- chore: update `ejs` to v7 (by [@alexander-akait](https://github.com/alexander-akait) in [#4873](https://github.com/webpack/webpack-cli/pull/4873))

## 2.2.0

### Minor Changes

- feat: stop asking about HTML and CSS in `init`, scaffold TypeScript on webpack's own support, and keep one question for the CSS tools webpack does not cover (PostCSS, Sass, Less, Stylus, and each preprocessor with PostCSS) (by [@alexander-akait](https://github.com/alexander-akait) in [#4836](https://github.com/webpack/webpack-cli/pull/4836))

- feat: use webpack's native CSS and HTML support in the `init` templates (by [@bjohansebas](https://github.com/bjohansebas) in [#4833](https://github.com/webpack/webpack-cli/pull/4833))

## 2.1.0

### Minor Changes

- Covert templates to ECMA modules syntax. (by [@ThierryRakotomanana](https://github.com/ThierryRakotomanana) in [#4709](https://github.com/webpack/webpack-cli/pull/4709))

### Patch Changes

- Use default logic to determine the host for webpack-dev-server. (by [@ThierryRakotomanana](https://github.com/ThierryRakotomanana) in [#4715](https://github.com/webpack/webpack-cli/pull/4715))

- Generate `webpack.config.ts` instead of `webpack.config.js` when TypeScript is selected. (by [@ThierryRakotomanana](https://github.com/ThierryRakotomanana) in [#4723](https://github.com/webpack/webpack-cli/pull/4723))

## 2.0.1

### Patch Changes

- Fix name of create-webpack-app package. (by [@alexander-akait](https://github.com/alexander-akait) in [#4704](https://github.com/webpack/webpack-cli/pull/4704))

## 2.0.0

### Major Changes

- The minimum supported version of Node.js is `20.9.0`. (by [@alexander-akait](https://github.com/alexander-akait) in [#4677](https://github.com/webpack/webpack-cli/pull/4677))

# 1.1.1 (2025-03-27)

### Bug Fixes

- fix: removed plugin-syntax-dynamic-import

# 1.1.0 (2024-12-20)

### Bug Fixes

- better default values ([8326501](https://github.com/webpack-cli/create-webpack-app/commit/8326501cc2ad65937b2f10a4ccb287e87cd28932))
- less dependencies ([eab2f39](https://github.com/webpack-cli/create-webpack-app/commit/eab2f3972e9c7b56a149761ac10e8e43b0a9339c))
- logging ([fca8c00](https://github.com/webpack-cli/create-webpack-app/commit/fca8c0073cb76a05035a4c8a8059e1a02e982c5e))
- publish ([6b8dbf5](https://github.com/webpack-cli/create-webpack-app/commit/6b8dbf5e3f69823374eb26ff5ac0827308e40bfd))
- reduce package size, avoid `*.d.ts` ([09c7cd7](https://github.com/webpack-cli/create-webpack-app/commit/09c7cd715f7c573be0d882fe45e2c3a5097916fd))

### Features

- init `create-webpack-app` package ([2739cea](https://github.com/webpack-cli/create-webpack-app/commit/2739cea843334e44e3ed8822d39005645a82a280))

# 1.0.1 (2024-12-19)

### Bug Fixes

- Fixed publish

# 1.0.0 (2024-12-19)

### Features

- init `create-webpack-app` package ([2739cea](https://github.com/webpack-cli/create-webpack-app/commit/2739cea843334e44e3ed8822d39005645a82a280))
