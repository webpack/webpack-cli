"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { run } = require("../../../utils/test-utils");

describe("config with invalid path supplied by CLI", () => {
  it("should throw error when invalid configuration path is passed to cli", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      path.resolve(__dirname, "invalid-webpack.config.js"),
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(
      stderr,
      `Failed to load '${path.resolve(__dirname, "invalid-webpack.config.js")}' config`,
    );
    assert.strictEqual(stdout, "");
  });
});
