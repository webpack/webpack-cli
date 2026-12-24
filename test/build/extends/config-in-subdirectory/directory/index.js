"use strict";

const WebpackCLITestPlugin = require("../../../../utils/webpack-cli-test-plugin");

module.exports = {
  extends: "./directory-base.config.js",
  plugins: [new WebpackCLITestPlugin()],
};
