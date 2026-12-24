"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { run } = require("../../../utils/test-utils");

describe("config with invalid export", () => {
  it("should throw error with configuration exporting invalid configuration", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      resolve(__dirname, "webpack.config.js"),
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, `Invalid configuration in '${resolve(__dirname, "webpack.config.js")}'`);
    assert.strictEqual(stdout, "");
  });
});
