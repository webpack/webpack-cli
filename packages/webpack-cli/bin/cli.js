#!/usr/bin/env node

import fs from "node:fs";
// The default import, because a missing named export, e.g. `enableCompileCache`, is a syntax error
import nodeModule from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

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
    !path.relative(localNodeModules, import.meta.filename).startsWith("..") &&
    // On Windows, `path.relative()` returns the second path when the paths are on different drives
    path.parse(localNodeModules).root === path.parse(import.meta.filename).root;

  // `path.relative()` because the case of the file name is inconsistent on Windows
  if (isInLocalNodeModules || path.relative(localFile, import.meta.filename) === "") {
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

  const { default: WebpackCLI } = await import("../lib/webpack-cli.js");
  const cli = new WebpackCLI();

  try {
    await cli.run(args);
  } catch (error) {
    cli.logger.error(error);
    process.exit(2);
  }
};

// An older global installation loads this file using `require()`, which fails with top-level await
// eslint-disable-next-line unicorn/prefer-top-level-await
runCLI(process.argv);
