"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { run } = require("../../../utils/test-utils");

describe("merge flag configuration", () => {
  it("show warning message when the merge config is absent", async () => {
    // 2.js doesn't exist, let's try merging with it
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "./1.js",
      "--config",
      "./2.js",
      "--merge",
    ]);

    assert.strictEqual(exitCode, 2);
    // Since the process will exit, nothing on stdout
    assert.strictEqual(stdout, "");
    // Confirm that the user is notified
    assertIncludes(stderr, "Failed to load './2.js' config");
  });
});
