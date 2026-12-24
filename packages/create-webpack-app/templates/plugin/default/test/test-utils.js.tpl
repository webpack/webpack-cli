const webpack = require("webpack");

/**
 * @param {string} exampleName name of the directory in `examples`
 * @returns {Promise<import("webpack").Stats>} result of the build
 */
function runExample(exampleName) {
  const config = require(`../examples/${exampleName}/webpack.config.js`);

  return new Promise((resolve, reject) => {
    const compiler = webpack({ mode: "development", ...config });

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
