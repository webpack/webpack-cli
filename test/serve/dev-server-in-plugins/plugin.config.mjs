// `import()` gets the same class as the CLI, `require()` gets another one
export default async (env) => {
  const { default: WebpackDevServer } = await import("webpack-dev-server");

  return {
    mode: "development",
    devtool: false,
    plugins: [new WebpackDevServer({ host: "127.0.0.1", port: Number(env.port) })],
  };
};
