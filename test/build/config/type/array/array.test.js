"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { cleanStderr, run } = require("../../../../utils/test-utils");

describe("array config", () => {
  it("is able to understand a configuration file in array format", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      resolve(__dirname, "webpack.config.js"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.ok(existsSync(resolve(__dirname, "./dist/dist-commonjs.js")));
    assert.ok(existsSync(resolve(__dirname, "./dist/dist-amd.js")));
  });

  it("respect cli args with config as an array", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--stats", "none"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    // should not print anything because of stats: none
    assert.strictEqual(stdout, "");
    assert.ok(existsSync(resolve(__dirname, "./dist/dist-commonjs.js")));
    assert.ok(existsSync(resolve(__dirname, "./dist/dist-amd.js")));
  });
});
