"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { cleanStderr, normalizeStderr, normalizeStdout, run } = require("../../utils/test-utils");

describe("output flag named bundles", () => {
  it("should output file given as flag instead of in configuration", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["-c", resolve(__dirname, "webpack.config.js"), "--output-path", "./binary"],
      false,
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should resolve the path to binary/a.bundle.js as ./binary/a.bundle.js", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["-c", resolve(__dirname, "webpack.config.js"), "--output-path", "binary"],
      false,
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should create multiple bundles with an overriding flag", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["-c", resolve(__dirname, "webpack.single.config.js"), "--output-path", "./bin"],
      false,
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should successfully compile multiple entries", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      resolve(__dirname, "webpack.multiple.config.js"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should output file in bin directory using default webpack config with warning for empty output value", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--output-path"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });
});
