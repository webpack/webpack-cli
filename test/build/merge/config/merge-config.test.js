"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("merge flag configuration", () => {
  it("merges two configurations together", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "./1.js",
      "--config",
      "./2.js",
      "--merge",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "WebpackCLITestPlugin"); // from 1.js
    assertIncludes(stdout, "second-output.js"); // from 2.js
  });

  it("merges more than two configurations together", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["--config", "./1.js", "--config", "./2.js", "--config", "./3.js", "--merge"],
      false,
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "WebpackCLITestPlugin"); // from 1.js
    assertIncludes(stdout, "target: 'node'"); // from 2.js
    assertIncludes(stdout, "third-output.js"); // from 3.js
  });

  it("merges two configurations together with flag alias", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "./1.js",
      "--config",
      "./2.js",
      "-m",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "WebpackCLITestPlugin"); // from 1.js
    assertIncludes(stdout, "second-output.js"); // from 2.js
  });

  it("fails when there are less than 2 configurations to merge", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--config", "./1.js", "--merge"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "At least two configurations are required for merge.");
    assert.strictEqual(stdout, "");
  });
});
