"use strict";

const WebpackCLITestPlugin = require("../../../../utils/webpack-cli-test-plugin");

module.exports = {
  extends: "./nested/middle.config.js",
  plugins: [new WebpackCLITestPlugin()],
};
