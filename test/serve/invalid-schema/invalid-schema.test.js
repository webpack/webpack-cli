"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { normalizeStderr, normalizeStdout, run } = require("../../utils/test-utils");

describe("invalid schema", () => {
  it("should log webpack error and exit process on invalid config", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "serve",
      "--config",
      "./webpack.config.mock.js",
    ]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log webpack error and exit process on invalid flag", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["serve", "--mode", "Yukihira"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log webpack-dev-server error and exit process on invalid flag", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["serve", "--port", "-1"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr).replace("Port", "options.port"));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log webpack-dev-server error and exit process on invalid config", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "serve",
      "--config",
      "./webpack-dev-server.config.mock.js",
    ]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });
});
