"use strict";

const path = require("node:path");
const webpack = require("webpack");

let CLI;

const configPath = (name) => path.resolve(__dirname, "create-compiler", name);

// Webpack before 5.112.0 doesn't apply `plugins` of multi configurations
const legacyWebpack = new Proxy(webpack, {
  get(target, property, receiver) {
    return property === "version" ? "5.111.0" : Reflect.get(target, property, receiver);
  },
});

class ExitError extends Error {}

describe("createCompiler", () => {
  beforeAll(async () => {
    ({ default: CLI } = await import("../../packages/webpack-cli/lib/webpack-cli"));
  });

  let cli;

  beforeEach(() => {
    cli = new CLI();

    jest.spyOn(cli.logger, "error").mockImplementation(() => {});
    jest.spyOn(process, "exit").mockImplementation((code) => {
      throw new ExitError(`process.exit(${code})`);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should apply multi compiler plugins on webpack before 5.112.0 and prepare the compiler before running", async () => {
    const objectPlugin = { apply: jest.fn() };
    const functionPlugin = jest.fn();
    let isPreparedBeforeRun;

    const stats = await new Promise((resolve, reject) => {
      cli
        .createCompiler(
          { webpack: legacyWebpack, config: [configPath("webpack.config.js")], argv: { env: {} } },
          (error, stats) => (error ? reject(error) : resolve(stats)),
          () => [objectPlugin, functionPlugin, false],
          (compiler) => {
            isPreparedBeforeRun = !compiler.running;
          },
        )
        .catch(reject);
    });

    expect(isPreparedBeforeRun).toBe(true);
    expect(objectPlugin.apply).toHaveBeenCalledTimes(1);
    expect(objectPlugin.apply.mock.calls[0][0]).toBeInstanceOf(webpack.MultiCompiler);
    expect(functionPlugin).toHaveBeenCalledTimes(1);
    expect(functionPlugin.mock.contexts[0]).toBeInstanceOf(webpack.MultiCompiler);
    expect(functionPlugin.mock.calls[0][0]).toBeInstanceOf(webpack.MultiCompiler);
    expect(stats.hasErrors()).toBe(false);
    expect(stats.stats.map((item) => item.compilation.name)).toEqual(["one", "two"]);
  });

  it("should report an error thrown while creating the compiler", async () => {
    await expect(
      cli.createCompiler({
        webpack,
        config: [configPath("throwing-plugin.webpack.config.js")],
        argv: { env: {} },
      }),
    ).rejects.toThrow(ExitError);

    expect(process.exit).toHaveBeenCalledWith(2);
    expect(cli.logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Plugin failure" }),
    );
  });

  it("should report an error thrown while preparing the compiler", async () => {
    const error = new Error("Prepare failure");

    await expect(
      cli.createCompiler(
        { webpack, config: [configPath("webpack.config.js")], argv: { env: {} } },
        () => {},
        undefined,
        () => {
          throw error;
        },
      ),
    ).rejects.toThrow(ExitError);

    expect(process.exit).toHaveBeenCalledWith(2);
    expect(cli.logger.error).toHaveBeenCalledWith(error);
  });
});
