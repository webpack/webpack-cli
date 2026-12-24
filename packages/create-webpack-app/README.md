<div>
    <a href="https://github.com/webpack/webpack-cli">
        <img width="200" height="200" src="https://webpack.js.org/assets/icon-square-big.svg">
    </a>
</div>

# create-webpack-app CLI

## About

- `create-webpack-app` is a cli tool that enables developers to scaffold a new webpack project quickly. It provides developers with a flexible set of commands to increase speed when setting up a custom webpack project. webpack CLI addresses these needs by providing tools to improve the setup of custom webpack configuration.
- It also supports several front-end frameworks and libraries like React, Vue, Svelte and pure project.
- Webpack Loader and Plugin scaffolding is also supported.

## Supported arguments and commands

### Usage

```bash
npx create-webpack-app [command] [options]
```

### Commands

- `init` (also used by default when nothing specified) - project generator
- `loader` - loader generator
- `plugin` - plugin generator

### CLI options

**To generate default template**

```bash
npx create-webpack-app
```

**To generate with default answers**

```bash
npx create-webpack-app -f
```

or

```bash
npx create-webpack-app --force
```

**To generate in a specified path**

```bash
npx create-webpack-app [generation-path]
```

**To generate a project according to a template**

```bash
npx create-webpack-app --template <template-name>
```

Available templates:

- `default` (used by default when nothing specified) - generate a basic template for JS(TS)/CSS/HTML without any frameworks
- [`react`](https://react.dev/)
- [`vue`](https://vuejs.org/)
- [`svelte`](https://svelte.dev/)

Every template scaffolds `index.html` as the entry point of the project and relies on
webpack's built-in HTML and CSS support (webpack >= 5.109), so the generated projects
carry no `html-webpack-plugin`, `css-loader`, `style-loader` or `mini-css-extract-plugin`.
Picking Sass, Less, Stylus or PostCSS adds only that tool's loader on top.

Available templates for `loader` and `plugin` generators:

- `default` (used by default when nothing specified) - generate bootstrap code

### TypeScript

The `default` template asks how TypeScript should be compiled:

- by webpack itself, which supports erasable syntax only (no `enum` or `.tsx`) and doesn't check the types
- by `ts-loader`, which checks the types while it builds and handles `.tsx`, `enum` and decorators

The `react`, `vue` and `svelte` templates always use `ts-loader`. The versions which are installed with it depend on the version of Node.js that runs `create-webpack-app`:

| Node.js          | TypeScript | `ts-loader` |
| ---------------- | ---------- | ----------- |
| 22.12 or greater | 7          | 10          |
| Below 22.12      | 6          | 9           |

A TypeScript project has a `webpack.config.ts`, which Node.js 22.18 or greater (except 23.0 - 23.5) loads itself. On other versions `create-webpack-app` also installs `tsx`, which loads it.
