"use strict";

const WebpackCLITestPlugin = require("../../../../utils/webpack-cli-test-plugin");

module.exports = {
  extends: "./missing.config.js",
  plugins: [new WebpackCLITestPlugin()],
};
