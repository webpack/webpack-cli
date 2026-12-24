const path = require("node:path");

module.exports = {
  context: __dirname,
  // The example prints to the console, run it with `node examples/simple/example_dist/main.chunk.js`
  target: "node",
  entry: "./src/index.js",
  output: {
    path: path.join(__dirname, "example_dist"),
    filename: "[name].chunk.js",
  },
  module: {
    rules: [
      {
        test: /\.js$/,
        use: [
          {
            loader: "example-loader",
            options: {},
          },
        ],
      },
    ],
  },
  resolveLoader: {
    alias: {
      "example-loader": require.resolve("../../src/"),
    },
  },
};
