"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { describe, it } = require("node:test");

const { cleanStderr, run } = require("../../../utils/test-utils");

const devFile = path.join(__dirname, "./dist/dev.js");
const prodFile = path.join(__dirname, "./dist/prod.js");

describe("env array", () => {
  it("is able to set two different environments for an array configuration", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);

    const { execa } = await import("execa");
    const devScript = await execa("node", [devFile]);
    const prodScript = await execa("node", [prodFile]);

    assert.strictEqual(devScript.stdout, "environment is development");
    assert.strictEqual(prodScript.stdout, "environment is production");
  });
});
