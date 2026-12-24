"use strict";

/* eslint-disable n/no-deprecated-api -- Loaders of configurations use `require.extensions` */

const fs = require("node:fs");

// Stands for a package which compiles configurations. The configurations in the tests aren't valid
// JavaScript, so they load only when the right hook is registered. Every hook prints how it is used.

/**
 * @param {unknown} value value of an option
 * @param {string} filename compiled file
 * @returns {unknown} value which is the same on every machine
 */
const normalize = (value, filename) => {
  if (typeof value === "function") {
    return `matches: ${value(filename)}`;
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalize(item, filename));
  }

  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, normalize(item, filename)]),
    );
  }

  return value === `node${process.version.slice(1)}` ? "node<version>" : value;
};

const register = (name, extensions, options) => {
  for (const extension of extensions) {
    const previous = require.extensions[extension] || require.extensions[".js"];

    require.extensions[extension] = (module, filename) => {
      const source = fs.readFileSync(filename, "utf8");

      if (!source.startsWith("@@")) {
        previous(module, filename);
        return;
      }

      console.log(`loader: ${JSON.stringify({ name, options: normalize(options, filename) })}`);
      module._compile(source.slice(2), filename);
    };
  }
};

const registerWithOptions = (name) => (options) =>
  register(name, [options.extensions].flat(), options);

const loaders = {
  "@babel/register": () => registerWithOptions("@babel/register"),
  "@mdx-js/register": () => register("@mdx-js/register", [".md", ".mdx"]),
  "@swc/register": () => registerWithOptions("@swc/register"),
  "coffeescript/register": () =>
    register("coffeescript/register", [".coffee", ".litcoffee", ".md"]),
  "esbuild-register/dist/node": () => ({
    register: registerWithOptions("esbuild-register/dist/node"),
  }),
  esm: () => () => () => {
    register("esm", [".js"]);

    return { _extensions: require.extensions };
  },
  "sucrase/dist/register": () => ({
    registerJS: (options) => register("sucrase/dist/register", [".js"], options),
    registerJSX: (options) => register("sucrase/dist/register", [".jsx"], options),
    registerTS: (options) => register("sucrase/dist/register", [".ts"], options),
    registerTSX: (options) => register("sucrase/dist/register", [".tsx"], options),
  }),
  "sucrase/register/jsx": () => register("sucrase/register/jsx", [".jsx"]),
  "sucrase/register/ts": () => register("sucrase/register/ts", [".ts"]),
  "sucrase/register/tsx": () => register("sucrase/register/tsx", [".tsx"]),
  "ts-node/register": () => register("ts-node/register", [".ts", ".cts", ".mts", ".tsx"]),
  "tsx/cjs": () => register("tsx/cjs", [".ts", ".cts", ".mts", ".tsx", ".jsx"]),
};

module.exports = (name) => loaders[name]();
