"use strict";

const WebpackCLITestPlugin = require("../../../../utils/webpack-cli-test-plugin");

module.exports = () => {
  console.log("derived.webpack.config.js");

  return {
    extends: "./base.webpack.config.js",
    mode: "development",
    entry: "./src/index.js",
    plugins: [new WebpackCLITestPlugin()],
  };
};
