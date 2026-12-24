import assert from "node:assert/strict";
import path from "node:path";
import { beforeEach, describe, it } from "node:test";
import webpack from "webpack";
import CLI from "../../packages/webpack-cli/lib/webpack-cli.mjs";

const __dirname = import.meta.dirname;

const configPath = (name) => path.resolve(__dirname, "create-compiler", name);

class ExitError extends Error {}

describe("createCompiler", () => {
  let cli;

  beforeEach((t) => {
    cli = new CLI();

    t.mock.method(cli.logger, "error", () => {});
    t.mock.method(process, "exit", (code) => {
      throw new ExitError(`process.exit(${code})`);
    });
  });

  it("should apply multi compiler plugins and prepare the compiler before running", async (t) => {
    const objectPlugin = { apply: t.mock.fn() };
    const functionPlugin = t.mock.fn();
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

    t.assert.strictEqual(isPreparedBeforeRun, true);
    t.assert.strictEqual(objectPlugin.apply.mock.callCount(), 1);
    t.assert.ok(objectPlugin.apply.mock.calls[0].arguments[0] instanceof webpack.MultiCompiler);
    t.assert.strictEqual(functionPlugin.mock.callCount(), 1);
    t.assert.ok(functionPlugin.mock.calls[0].this instanceof webpack.MultiCompiler);
    t.assert.ok(functionPlugin.mock.calls[0].arguments[0] instanceof webpack.MultiCompiler);
    t.assert.strictEqual(stats.hasErrors(), false);
    t.assert.deepStrictEqual(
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
