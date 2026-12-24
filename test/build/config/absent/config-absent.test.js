"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { run } = require("../../../utils/test-utils");

describe("config flag with non existent file", () => {
  it("should throw error with non-existent configuration file", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      path.resolve(__dirname, "webpack.config.js"),
    ]);

    // should throw with correct exit code
    assert.strictEqual(exitCode, 2);
    // Should contain the correct error message
    assertIncludes(
      stderr,
      `Failed to load '${path.resolve(__dirname, "webpack.config.js")}' config`,
    );
    assert.strictEqual(stdout, "");
  });
});
