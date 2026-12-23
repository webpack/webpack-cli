"use strict";

// Reached only when webpack-cli resolves this directory with `require()`.
console.log("config-dir/index.js was executed");

module.exports = {
  mode: "development",
  entry: "./index.js",
};
