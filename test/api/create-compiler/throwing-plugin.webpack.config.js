"use strict";

module.exports = {
  mode: "development",
  context: __dirname,
  entry: "./src/index.js",
  plugins: [
    {
      apply() {
        throw new Error("Plugin failure");
      },
    },
  ],
};
