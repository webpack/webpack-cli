import path from "node:path";

export default {
  mode: "development",
  entry: "./main.js",
  output: {
    path: path.resolve(import.meta.dirname, "dist"),
    filename: "foo.bundle.js",
  },
};
