"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { cleanStderr, normalizeStdout, run } = require("../../utils/test-utils");

describe('"analyze" option', () => {
  it("should not load webpack-bundle-analyzer plugin twice with --analyze flag and plugin", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "-c",
      "./analyze.config.js",
      "--analyze",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");

    // webpack-bundle-analyzer moved its messages between stdout and stderr across releases,
    // so look for them in both
    const output = normalizeStdout(`${stdout}\n${stderr}`);

    assert.strictEqual(output.match(/Webpack Bundle Analyzer saved report to/g).length, 1);
  });
});
