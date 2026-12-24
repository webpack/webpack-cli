import path from "node:path";

// eslint-disable-next-line unicorn/no-unnecessary-await
const mode = await "development";

export default {
  mode,
  entry: "./main.js",
  output: {
    path: path.resolve(import.meta.dirname, "dist"),
    filename: "foo.bundle.js",
  },
};
