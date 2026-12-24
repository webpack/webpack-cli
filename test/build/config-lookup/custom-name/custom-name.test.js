"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("custom config file", () => {
  it("should work with cjs format", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      resolve(__dirname, "config.webpack.js"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should work with esm format", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      resolve(__dirname, "config.webpack.mjs"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });
});
