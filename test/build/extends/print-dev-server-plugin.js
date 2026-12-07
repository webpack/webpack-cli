"use strict";

class PrintDevServerPlugin {
  apply(compiler) {
    compiler.hooks.afterEnvironment.tap("PrintDevServerPlugin", () => {
      console.log(
        `${compiler.options.name} devServer: ${JSON.stringify(compiler.options.devServer)}`,
      );
      console.log(
        `${compiler.options.name} extensions: ${JSON.stringify(compiler.options.resolve.extensions)}`,
      );
      console.log(
        `${compiler.options.name} plugins: ${compiler.options.plugins.filter((plugin) => plugin instanceof PrintDevServerPlugin).length}`,
      );
      console.log(
        `${compiler.options.name} CLI plugins: ${compiler.options.plugins.filter((plugin) => plugin && plugin.constructor.name === "CLIPlugin").length}`,
      );
    });
  }
}

module.exports = PrintDevServerPlugin;
