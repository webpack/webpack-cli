"use strict";

const WebpackDevServer = require("webpack-dev-server");

module.exports = (env) => [
  {
    name: "a",
    mode: "development",
    devtool: false,
    entry: "./src/index.js",
    output: { filename: "a.js" },
    plugins: [new WebpackDevServer({ host: "127.0.0.1", port: Number(env.port) })],
  },
  {
    name: "b",
    mode: "development",
    devtool: false,
    entry: "./src/b.js",
    output: { filename: "b.js" },
    devServer: { host: "127.0.0.1", port: Number(env.port2) },
  },
];
