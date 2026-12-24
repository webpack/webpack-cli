"use strict";

const WebpackCLITestPlugin = require("../../../../utils/webpack-cli-test-plugin");

module.exports = {
  extends: "./self.config.js",
  plugins: [new WebpackCLITestPlugin()],
};
