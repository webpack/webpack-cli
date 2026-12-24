"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { run } = require("../../../utils/test-utils");

describe("config error", () => {
  it("should throw error with invalid configuration", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      resolve(__dirname, "webpack.config.mjs"),
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid configuration object");
    assertIncludes(stderr, '"development" | "production" | "none"');
    assert.strictEqual(stdout, "");
  });

  it("should throw syntax error and exit with non-zero exit code", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      resolve(__dirname, "syntax-error.mjs"),
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Unexpected token");
    assert.strictEqual(stdout, "");
  });

  it("should throw syntax error and exit with non-zero exit code (force ESM loading)", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["-c", resolve(__dirname, "syntax-error.mjs")],
      {
        env: { WEBPACK_CLI_FORCE_LOAD_ESM_CONFIG: true },
      },
    );

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Unexpected token");
    assert.strictEqual(stdout, "");
  });
});
