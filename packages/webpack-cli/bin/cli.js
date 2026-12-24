#!/usr/bin/env node

"use strict";

// This file is CommonJS and `package.json` has no `"type": "module"`, because the bin of `webpack`
// passes a path to `import()` for ECMAScript modules, which fails on Windows

const fs = require("node:fs");
const nodeModule = require("node:module");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

// Other runtimes, e.g. Bun, can lack the compile cache
if (nodeModule.enableCompileCache) {
  try {
    const { status, directory } = nodeModule.enableCompileCache();

    // Minimizer workers and other child processes start without the cache;
    // the variable Node reads at startup hands them the same directory. Only a
    // fresh start returns the base directory, which children tag by version.
    if (
      status === nodeModule.constants.compileCacheStatus.ENABLED &&
      process.env.NODE_COMPILE_CACHE === undefined
    ) {
      process.env.NODE_COMPILE_CACHE = directory;
    }
  } catch {
    // Ignore errors
  }
}

/**
 * Finds the local installation of `webpack-cli` resolved from the current directory, unless it is
 * this file, the same as `import-local` does.
 * @returns {string | undefined} path to the CLI of the local installation
 */
const findLocalCLI = () => {
  let cwd;

  try {
    cwd = fs.realpathSync(process.cwd());
  } catch (error) {
    if (error.code !== "ENOENT") {
      return undefined;
    }

    cwd = path.resolve(process.cwd());
  }

  let localFile;

  try {
    localFile = nodeModule
      .createRequire(path.join(cwd, "noop.js"))
      .resolve("webpack-cli/bin/cli.js");
  } catch {
    return undefined;
  }

  const localNodeModules = path.join(process.cwd(), "node_modules");
  const isInLocalNodeModules =
    !path.relative(localNodeModules, __filename).startsWith("..") &&
    // On Windows, `path.relative()` returns the second path when the paths are on different drives
    path.parse(localNodeModules).root === path.parse(__filename).root;

  // `path.relative()` because the case of the file name is inconsistent on Windows
  if (isInLocalNodeModules || path.relative(localFile, __filename) === "") {
    return undefined;
  }

  return localFile;
};

const runCLI = async (args) => {
  // Prefer the local installation of `webpack-cli` when one exists. Look for it
  // before loading the (heavier) CLI implementation: a delegated run then never
  // loads it, and `WEBPACK_CLI_SKIP_IMPORT_LOCAL` skips the lookup too.
  const localCLI = process.env.WEBPACK_CLI_SKIP_IMPORT_LOCAL ? undefined : findLocalCLI();

  if (localCLI) {
    await import(pathToFileURL(localCLI).href);

    return;
  }

  process.title = "webpack";

  const { default: WebpackCLI } = await import("../lib/webpack-cli.mjs");
  const cli = new WebpackCLI();

  try {
    await cli.run(args);
  } catch (error) {
    cli.logger.error(error);
    process.exit(2);
  }
};

runCLI(process.argv);
