"use strict";

const WebpackCLITestPlugin = require("../../../../utils/webpack-cli-test-plugin");

module.exports = {
  extends: "./both.config.js",
  plugins: [new WebpackCLITestPlugin()],
};
