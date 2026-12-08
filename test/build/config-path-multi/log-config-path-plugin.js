const path = require("node:path");

module.exports = class LogConfigPathPlugin {
  apply(compiler) {
    compiler.hooks.afterEnvironment.tap("LogConfigPathPlugin", () => {
      const { buildDependencies } = compiler.options.cache;
      const configPaths = ((buildDependencies && buildDependencies.defaultConfig) || []).map(
        (item) => path.basename(typeof item === "string" ? item : item.dependency),
      );

      console.log(`config paths for ${compiler.options.name}: [${configPaths.join(", ")}]`);
    });
  }
};
