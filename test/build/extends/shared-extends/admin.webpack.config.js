"use strict";

module.exports = {
  name: "admin",
  extends: "./web.webpack.config.js",
  output: { filename: "admin.js" },
  devServer: { port: 9002 },
};
