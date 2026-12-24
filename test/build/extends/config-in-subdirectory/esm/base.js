// Top-level await, so `require()` can't load this file
const mode = await Promise.resolve("development");

export default {
  mode,
  entry: "./src/index.js",
  plugins: [
    {
      apply() {
        console.log("esm base applied");
      },
    },
  ],
};
