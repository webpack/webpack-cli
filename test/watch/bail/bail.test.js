"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { cleanStderr, runWatch } = require("../../utils/test-utils");

describe('"bail" option', () => {
  it('should not log warning in not watch mode without the "watch" option', async () => {
    const { stderr, stdout } = await runWatch(__dirname, ["-c", "watch-webpack.config.js"]);

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it('should not log warning without the "bail" option', async () => {
    const { stderr, stdout } = await runWatch(__dirname, ["-c", "no-bail-webpack.config.js"]);

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should log warning in watch mode", async () => {
    const { stderr, stdout } = await runWatch(__dirname, [
      "-c",
      "bail-webpack.config.js",
      "--watch",
    ]);

    assertIncludes(
      stderr,
      'You are using "bail" with "watch". "bail" will still exit webpack when the first error is found.',
    );
    assert.ok(stdout);
  });

  it("should log warning in watch mode #2", async () => {
    const { stderr, stdout } = await runWatch(__dirname, [
      "-c",
      "bail-and-watch-webpack.config.js",
    ]);

    assertIncludes(
      stderr,
      'You are using "bail" with "watch". "bail" will still exit webpack when the first error is found.',
    );
    assert.ok(stdout);
  });

  it("should log warning in case of multiple compilers", async () => {
    const { stderr, stdout } = await runWatch(__dirname, ["-c", "multi-webpack.config.js"]);

    assertIncludes(
      stderr,
      'You are using "bail" with "watch". "bail" will still exit webpack when the first error is found.',
    );
    assert.ok(stdout);
  });
});
