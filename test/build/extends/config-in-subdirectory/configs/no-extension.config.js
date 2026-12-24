"use strict";

const WebpackCLITestPlugin = require("../../../../utils/webpack-cli-test-plugin");

module.exports = {
  extends: "./base.config",
  plugins: [new WebpackCLITestPlugin()],
};
