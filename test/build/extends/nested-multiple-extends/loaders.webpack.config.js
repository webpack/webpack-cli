"use strict";

const path = require("node:path");

module.exports = {
  // The same file as in `dev-server.webpack.config.js`, spelled in another way
  extends: path.resolve(__dirname, "./common.webpack.config.js"),
  resolve: { extensions: [".ts", "..."] },
};
