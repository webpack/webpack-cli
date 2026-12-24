"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { cleanStderr, run } = require("../../utils/test-utils");

describe("bail and watch warning", () => {
  it("should not log warning in not watch mode", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "bail-webpack.config.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it('should not log warning in not watch mode without the "bail" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "no-bail-webpack.config.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });
});
