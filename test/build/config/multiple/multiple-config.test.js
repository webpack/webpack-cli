"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("multiple configuration files", () => {
  it("should not throw error and spawn compilers for each configuration file", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "webpack1.config.js",
      "--config",
      "webpack2.config.js",
    ]);

    // Should contain the correct exit code
    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    // Should spawn multiple compilers
    assertIncludes(stdout, "amd:");
    assertIncludes(stdout, "commonjs:");
  });
});
