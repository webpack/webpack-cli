import path from "node:path";

export default {
  entry: "./a.js",
  output: {
    path: path.resolve(import.meta.dirname, "dist"),
    filename: "a.bundle.js",
  },
};
