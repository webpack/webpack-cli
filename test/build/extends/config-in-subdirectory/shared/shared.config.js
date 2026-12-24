"use strict";

const WebpackCLITestPlugin = require("../../../../utils/webpack-cli-test-plugin");

module.exports = {
  extends: "./shared-base.config.js",
  plugins: [new WebpackCLITestPlugin()],
};
