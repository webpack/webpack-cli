"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("mode flags with config", () => {
  it("should run in production mode when --mode=production is passed", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--mode",
      "production",
      "--config",
      "./webpack.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assertIncludes(stdout, "mode: 'production'");
  });

  it("should run in development mode when --mode=development is passed", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--mode",
      "development",
      "--config",
      "./webpack.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assertIncludes(stdout, "mode: 'development'");
  });

  it("should run in none mode when --mode=none is passed", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--mode",
      "none",
      "--config",
      "./webpack.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assertIncludes(stdout, "mode: 'none'");
  });

  it('should use mode from flag over "process.env.NODE_ENV"', async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--mode", "none", "-c", "webpack.config2.js"],
      [],
      {
        NODE_ENV: "production",
      },
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'none'");
  });

  it("should use mode from config over NODE_ENV", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "webpack.config2.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'development'");
  });

  it("should use mode from config when multiple config are supplied", async () => {
    const { exitCode, stdout, stderr } = await run(__dirname, [
      "-c",
      "webpack.config3.js",
      "-c",
      "webpack.config2.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'development'");
    assert.strictEqual(stdout.match(/mode: 'development'/g).length, 1);
  });

  it("mode flag should apply to all configs", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--mode",
      "none",
      "-c",
      "./webpack.config3.js",
      "-c",
      "./webpack.config2.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'none'");
    assert.strictEqual(stdout.match(/mode: 'none'/g).length, 2);
  });

  it("only config where mode is absent pick up from NODE_ENV", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["-c", "./webpack.config3.js", "-c", "./webpack.config2.js"],
      {
        env: {
          NODE_ENV: "production",
        },
      },
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "mode: 'production'");
    assertIncludes(stdout, "mode: 'development'");
    assert.strictEqual(stdout.match(/mode: 'production'/g).length, 1);
    assert.strictEqual(stdout.match(/mode: 'development'/g).length, 1);
  });
});
