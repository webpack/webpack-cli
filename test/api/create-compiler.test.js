import assert from "node:assert/strict";
import path from "node:path";
import { beforeEach, describe, it } from "node:test";
import { stripVTControlCharacters } from "node:util";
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

  it("should install and apply `webpack-bundle-analyzer`", async (t) => {
    const applied = Promise.withResolvers();

    // The real plugin starts a server and opens a browser
    t.mock.module("webpack-bundle-analyzer", {
      defaultExport: {
        BundleAnalyzerPlugin: class BundleAnalyzerPlugin {
          apply(compiler) {
            applied.resolve(compiler);
          }
        },
      },
    });
    t.mock.method(cli, "isPackageInstalled", async () => false);
    t.mock.method(cli.logger, "success", () => {});

    const installPackage = t.mock.method(cli, "installPackage", async (name, { preMessage }) => {
      preMessage();

      return name;
    });

    await cli.createCompiler({
      webpack,
      config: [configPath("webpack.config.js")],
      analyze: true,
      argv: { env: {} },
    });

    t.assert.strictEqual(installPackage.mock.calls[0].arguments[0], "webpack-bundle-analyzer");
    t.assert.match(
      stripVTControlCharacters(cli.logger.error.mock.calls[0].arguments[0]),
      /webpack-bundle-analyzer is not installed/,
    );
    t.assert.match(
      stripVTControlCharacters(cli.logger.success.mock.calls[0].arguments[0]),
      /webpack-bundle-analyzer was installed successfully/,
    );
    // The plugin is loaded and applied after the compiler is created
    t.assert.ok((await applied.promise) instanceof webpack.Compiler);
  });
});
