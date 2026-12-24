"use strict";

const WebpackCLITestPlugin = require("../../../../utils/webpack-cli-test-plugin");

module.exports = {
  extends: "./default-base.config.js",
  plugins: [new WebpackCLITestPlugin()],
};
