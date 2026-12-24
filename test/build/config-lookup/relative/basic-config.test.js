"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("relative path to config", () => {
  it("should work", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "webpack.config.js",
      "--output-path",
      "./binary/a",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should work #2", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./webpack.config.js",
      "--output-path",
      "./binary/b",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });
});
