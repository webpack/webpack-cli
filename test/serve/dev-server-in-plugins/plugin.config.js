"use strict";

const WebpackDevServer = require("webpack-dev-server");

module.exports = (env) => ({
  mode: "development",
  devtool: false,
  plugins: [new WebpackDevServer({ host: "127.0.0.1", port: Number(env.port) })],
});
