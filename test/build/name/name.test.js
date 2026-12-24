"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { cleanStderr, run } = require("../../utils/test-utils");

describe("name flag", () => {
  it("should set the flag in the config", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--name", "config-name"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "name: 'config-name'");
  });
});
