"use strict";

class LoopbackOnlyDevServerPlugin {
  apply(compiler) {
    compiler.options.devServer = { ...compiler.options.devServer, host: "127.0.0.1" };
  }
}

module.exports = {
  mode: "development",
  devtool: false,
  plugins: [new LoopbackOnlyDevServerPlugin()],
};
