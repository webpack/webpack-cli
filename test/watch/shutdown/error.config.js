module.exports = {
  mode: "development",
  entry: "./src/missing.js",
  plugins: [
    {
      apply(compiler) {
        compiler.hooks.shutdown.tap("ShutdownTest", () => {
          console.log("Compiler shutdown");
        });
      },
    },
  ],
};
