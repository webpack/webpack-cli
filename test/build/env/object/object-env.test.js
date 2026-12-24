"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { describe, it } = require("node:test");

const { cleanStderr, run } = require("../../../utils/test-utils");

describe("env object", () => {
  it("is able to set env for an object", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);

    const { execa } = await import("execa");
    const executable = path.join(__dirname, "./dist/main.js");
    const bundledScript = await execa("node", [executable]);

    assert.strictEqual(bundledScript.stdout, "environment is development");
  });
});
