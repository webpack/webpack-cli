"use strict";

const WebpackCLITestPlugin = require("../../../../utils/webpack-cli-test-plugin");

// An inherited `extends` has to be applied too
module.exports = Object.assign(Object.create({ extends: "./shared-base.config.js" }), {
  plugins: [new WebpackCLITestPlugin()],
});
