"use strict";

/* eslint-disable n/no-deprecated-api -- Loaders of configurations use `require.extensions` */

const fs = require("node:fs");

// Stands for a package which compiles configurations, e.g. `ts-node/register`. The configurations
// in the tests aren't valid JavaScript, so they load only when this file is registered.
for (const extension of [
  ".coffee",
  ".cts",
  ".js",
  ".jsx",
  ".litcoffee",
  ".md",
  ".mdx",
  ".mts",
  ".ts",
  ".tsx",
]) {
  const previous = require.extensions[extension] || require.extensions[".js"];

  require.extensions[extension] = (module, filename) => {
    const source = fs.readFileSync(filename, "utf8");

    if (source.startsWith("@@")) {
      module._compile(source.slice(2), filename);
    } else {
      previous(module, filename);
    }
  };
}
