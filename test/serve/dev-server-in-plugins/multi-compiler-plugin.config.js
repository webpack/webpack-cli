"use strict";

const WebpackDevServer = require("webpack-dev-server");

module.exports = (env) => {
  const configs = [
    { name: "app", mode: "development", devtool: false, devServer: { port: Number(env.port2) } },
  ];

  configs.plugins = [new WebpackDevServer({ host: "127.0.0.1", port: Number(env.port) })];

  return configs;
};
