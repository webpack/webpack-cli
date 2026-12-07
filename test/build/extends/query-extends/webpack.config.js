"use strict";

const path = require("node:path");
const { pathToFileURL } = require("node:url");
const PrintDevServerPlugin = require("../print-dev-server-plugin");

const base = pathToFileURL(path.resolve(__dirname, "./base.webpack.config.mjs")).href;

module.exports = {
  name: "query",
  mode: "development",
  entry: "./src/index.js",
  // Every query loads a separate module
  extends: [`${base}?variant=dev-server`, `${base}?variant=typescript`],
  plugins: [new PrintDevServerPlugin()],
};
