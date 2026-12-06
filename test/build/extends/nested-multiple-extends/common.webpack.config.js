"use strict";

const PrintDevServerPlugin = require("../print-dev-server-plugin");

module.exports = {
  name: "nested",
  mode: "development",
  entry: "./src/index.js",
  devServer: { host: "0.0.0.0", port: 9000 },
  plugins: [new PrintDevServerPlugin()],
};
