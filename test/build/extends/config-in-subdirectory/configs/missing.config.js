"use strict";

const WebpackCLITestPlugin = require("../../../../utils/webpack-cli-test-plugin");

module.exports = {
  extends: "./not-found.config.js",
  plugins: [new WebpackCLITestPlugin()],
};
