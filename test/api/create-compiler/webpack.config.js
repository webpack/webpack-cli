"use strict";

const path = require("node:path");

const config = (name) => ({
  name,
  mode: "development",
  devtool: false,
  context: __dirname,
  entry: "./src/index.js",
  output: { path: path.resolve(__dirname, "dist", name) },
});

module.exports = [config("one"), config("two")];
