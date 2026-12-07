"use strict";

const PrintDevServerPlugin = require("../print-dev-server-plugin");

module.exports = {
  name: "empty",
  mode: "development",
  entry: "./src/index.js",
  extends: [],
  devServer: { host: "127.0.0.1", port: 9000 },
  plugins: [new PrintDevServerPlugin()],
};
