const path = require("node:path");
const webpack = require("webpack");

/**
 * @param {string} exampleName name of the directory in `examples`
 * @returns {Promise<import("webpack").Stats>} result of the build
 */
function runExample(exampleName) {
  const config = require(`../examples/${exampleName}/webpack.config.js`);

  return new Promise((resolve, reject) => {
    const compiler = webpack({
      mode: "development",
      ...config,
      // Keep the output of `build:example`
      output: { ...config.output, path: path.join(__dirname, "output") },
    });

    compiler.run((err, stats) => {
      compiler.close((closeErr) => {
        if (err || closeErr) {
          reject(err || closeErr);
        } else {
          resolve(stats);
        }
      });
    });
  });
}

module.exports = { runExample };
