import assert from "node:assert/strict";
import path from "node:path";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import webpack from "webpack";
import CLI from "../../packages/webpack-cli/lib/webpack-cli.mjs";

const __dirname = import.meta.dirname;

const configPath = (name) => path.resolve(__dirname, "create-compiler", name);

class ExitError extends Error {}

describe("createCompiler", () => {
  let cli;

  beforeEach(() => {
    cli = new CLI();

    mock.method(cli.logger, "error", () => {});
    mock.method(process, "exit", (code) => {
      throw new ExitError(`process.exit(${code})`);
    });
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it("should apply multi compiler plugins and prepare the compiler before running", async () => {
    const objectPlugin = { apply: mock.fn() };
    const functionPlugin = mock.fn();
    let isPreparedBeforeRun;

    const stats = await new Promise((resolve, reject) => {
      cli
        .createCompiler(
          { webpack, config: [configPath("webpack.config.js")], argv: { env: {} } },
          (error, stats) => (error ? reject(error) : resolve(stats)),
          () => [objectPlugin, functionPlugin, false],
          (compiler) => {
            isPreparedBeforeRun = !compiler.running;
          },
        )
        .catch(reject);
    });

    assert.strictEqual(isPreparedBeforeRun, true);
    assert.strictEqual(objectPlugin.apply.mock.callCount(), 1);
    assert.ok(objectPlugin.apply.mock.calls[0].arguments[0] instanceof webpack.MultiCompiler);
    assert.strictEqual(functionPlugin.mock.callCount(), 1);
    assert.ok(functionPlugin.mock.calls[0].this instanceof webpack.MultiCompiler);
    assert.ok(functionPlugin.mock.calls[0].arguments[0] instanceof webpack.MultiCompiler);
    assert.strictEqual(stats.hasErrors(), false);
    assert.deepStrictEqual(
      stats.stats.map((item) => item.compilation.name),
      ["one", "two"],
    );
  });

  it("should report an error thrown while creating the compiler", async () => {
    await assert.rejects(
      cli.createCompiler({
        webpack,
        config: [configPath("throwing-plugin.webpack.config.js")],
        argv: { env: {} },
      }),
      ExitError,
    );

    assert.deepStrictEqual(process.exit.mock.calls[0].arguments, [2]);
    assert.strictEqual(cli.logger.error.mock.calls[0].arguments[0].message, "Plugin failure");
  });

  it("should report an error thrown while preparing the compiler", async () => {
    const error = new Error("Prepare failure");

    await assert.rejects(
      cli.createCompiler(
        { webpack, config: [configPath("webpack.config.js")], argv: { env: {} } },
        () => {},
        undefined,
        () => {
          throw error;
        },
      ),
      ExitError,
    );

    assert.deepStrictEqual(process.exit.mock.calls[0].arguments, [2]);
    assert.deepStrictEqual(cli.logger.error.mock.calls[0].arguments, [error]);
  });
});
