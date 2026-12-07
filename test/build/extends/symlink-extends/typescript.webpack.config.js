"use strict";

module.exports = {
  // A symlink to `common.webpack.config.js`, created by the test
  extends: "./linked-common.webpack.config.js",
  resolve: { extensions: [".ts", "..."] },
};
