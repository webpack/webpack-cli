const path = require("node:path");
const <%= pluginIdentifier %> = require("../../src/index.js");

module.exports = {
  context: __dirname,
  // The example prints to the console, run it with `node examples/simple/example_dist/main.chunk.js`
  target: "node",
  entry: "./src/index.js",
  output: {
    path: path.join(__dirname, "example_dist"),
    filename: "[name].chunk.js",
  },
  plugins: [new <%= pluginIdentifier %>()],
};
