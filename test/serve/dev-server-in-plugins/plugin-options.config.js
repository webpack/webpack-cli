"use strict";

class DevServerOptionsPlugin {
  apply(compiler) {
    console.log(`watch: ${compiler.options.watch}`);

    compiler.options.devServer = {
      ...compiler.options.devServer,
      host: "127.0.0.1",
      devMiddleware: { stats: "minimal" },
    };
  }
}

module.exports = {
  mode: "development",
  devtool: false,
  stats: "normal",
  // Not every plugin is an object
  plugins: [new DevServerOptionsPlugin(), function functionPlugin() {}, false],
};
