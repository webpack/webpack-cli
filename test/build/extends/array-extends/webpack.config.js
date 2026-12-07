"use strict";

const PrintDevServerPlugin = require("../print-dev-server-plugin");

module.exports = {
  name: "array",
  mode: "development",
  entry: "./src/index.js",
  extends: "./bases.webpack.config.js",
  plugins: [new PrintDevServerPlugin()],
};
