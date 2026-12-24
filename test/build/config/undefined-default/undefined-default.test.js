"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { run } = require("../../../utils/test-utils");

describe("config flag with undefined default export config file", () => {
  it("should not throw error with no configuration or index file", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      resolve(__dirname, "webpack.config.js"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.match(stderr, /Default export is missing or nullish at/);
    assert.ok(stdout);
  });
});
