"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, readdir, run } = require("../../../utils/test-utils");

describe("source-map object", () => {
  it("should treat source-map settings right", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, []);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    // multi compilers
    assertIncludes(stdout, "devtool: 'source-map'");
    assertIncludes(stdout, "devtool: 'eval-cheap-module-source-map'");

    let files;

    try {
      files = await readdir(resolve(__dirname, "dist"));
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assert.strictEqual(files.length, 3);
  });

  it("should override entire array on flag", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--devtool",
      "source-map",
      "--output-path",
      "./binary",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "devtool: 'source-map'");

    let files;

    try {
      files = await readdir(resolve(__dirname, "binary"));
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assert.strictEqual(files.length, 4);
  });
});
