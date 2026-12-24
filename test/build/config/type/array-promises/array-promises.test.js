"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { cleanStderr, run } = require("../../../../utils/test-utils");

describe("array of promises", () => {
  it("is able to understand a configuration file as a promise", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.ok(existsSync(resolve(__dirname, "./binary/a-promise.js")));
    assert.ok(existsSync(resolve(__dirname, "./binary/b-promise.js")));
  });
});
