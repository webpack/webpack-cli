"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, readdir, run } = require("../../../utils/test-utils");

describe("source-map object", () => {
  it("should not write a source map for obj config", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.eval.config.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "devtool: 'eval-cheap-module-source-map'");

    let files;

    try {
      files = await readdir(resolve(__dirname, "dist"));
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assert.ok(files.length >= 1);
  });

  it("should write a sourcemap file", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.source.config.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "devtool: 'source-map'");
    assert.ok(existsSync(resolve(__dirname, "dist/dist-amd.js.map")));
  });

  it("should override config with source-map", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["-c", "./webpack.eval.config.js", "--devtool", "source-map", "--output-path", "./binary"],
      false,
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "devtool: 'source-map'");
    assert.ok(existsSync(resolve(__dirname, "binary/dist-amd.js.map")));
  });

  it("should override config with devtool false", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["-c", "./webpack.eval.config.js", "--no-devtool", "--output-path", "./binary"],
      false,
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "devtool: false");
    assert.ok(existsSync(resolve(__dirname, "binary/dist-amd.js.map")));
  });
});
