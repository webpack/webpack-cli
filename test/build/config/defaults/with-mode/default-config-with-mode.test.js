"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { cleanStderr, run } = require("../../../../utils/test-utils");

describe("default config with mode from cli", () => {
  it("should build and not throw error with development mode supplied", async () => {
    const { stdout, stderr, exitCode } = await run(__dirname, ["--mode", "development"]);
    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.notStrictEqual(stdout, undefined);
    assert.ok(existsSync(resolve(__dirname, "./binary/dev.bundle.js")));
  });
});
