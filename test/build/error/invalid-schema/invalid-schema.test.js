"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { run } = require("../../../utils/test-utils");

describe("invalid schema", () => {
  it("should log error on invalid config", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "./webpack.mock.config.js",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid configuration object");
    assert.strictEqual(stdout, "");
  });

  it("should log error on invalid plugin options", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "./webpack.plugin-mock.config.js",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid options object");
    assert.strictEqual(stdout, "");
  });

  it('should log error on invalid config using the "bundle" command', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "bundle",
      "--config",
      "./webpack.mock.config.js",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid configuration object");
    assert.strictEqual(stdout, "");
  });

  it('should log error on invalid config using the "serve" command', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "serve",
      "--config",
      "./webpack.mock.config.js",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid configuration object");
    assert.strictEqual(stdout, "");
  });

  it("should log error on invalid option", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--mode", "Yukihira"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--mode' option");
    assertIncludes(stderr, "Expected: 'development | production | none'");
    assert.strictEqual(stdout, "");
  });

  it("should log error on invalid option #1", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--cache-type", "Yukihira"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--cache-type' option");
    assertIncludes(stderr, "Expected: 'memory'");
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--cache-type' option");
    assertIncludes(stderr, "Expected: 'filesystem'");
    assert.strictEqual(stdout, "");
  });

  it('should log error on invalid option using "build" command', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["build", "--mode", "Yukihira"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--mode' option");
    assertIncludes(stderr, "Expected: 'development | production | none'");
    assert.strictEqual(stdout, "");
  });

  it('should log error on invalid option using "bundle" command', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["bundle", "--mode", "Yukihira"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--mode' option");
    assertIncludes(stderr, "Expected: 'development | production | none'");
    assert.strictEqual(stdout, "");
  });

  it('should log error on invalid option using "b" command', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["b", "--mode", "Yukihira"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--mode' option");
    assertIncludes(stderr, "Expected: 'development | production | none'");
    assert.strictEqual(stdout, "");
  });

  it('should log error on invalid option using "watch" command', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["watch", "--mode", "Yukihira"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--mode' option");
    assertIncludes(stderr, "Expected: 'development | production | none'");
    assert.strictEqual(stdout, "");
  });

  it('should log error on invalid option using "w" command', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["w", "--mode", "Yukihira"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--mode' option");
    assertIncludes(stderr, "Expected: 'development | production | none'");
    assert.strictEqual(stdout, "");
  });

  it('should log error on invalid option using "server" command', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["serve", "--mode", "Yukihira"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--mode' option");
    assertIncludes(stderr, "Expected: 'development | production | none'");
    assert.strictEqual(stdout, "");
  });

  it('should log error on invalid option using "s" command', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["s", "--mode", "Yukihira"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--mode' option");
    assertIncludes(stderr, "Expected: 'development | production | none'");
    assert.strictEqual(stdout, "");
  });

  it('should log error on invalid option using "s" command #1', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["s", "--cache-type", "Yukihira"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--cache-type' option");
    assertIncludes(stderr, "Expected: 'memory'");
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--cache-type' option");
    assertIncludes(stderr, "Expected: 'filesystem'");
    assert.strictEqual(stdout, "");
  });

  it('should log error on invalid option using "s" command #2', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["s", "--server-type", "Yukihira"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--server-type' option");
    assertIncludes(stderr, "Expected: 'http | https | http2'");
    assert.strictEqual(stdout, "");
  });

  it('should log error on invalid option using "s" command #3', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "s",
      "--cache-type",
      "Yukihira",
      "--server-type",
      "Yukihira",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--cache-type' option");
    assertIncludes(stderr, "Expected: 'memory'");
    assertIncludes(stderr, "Invalid value 'Yukihira' for the '--cache-type' option");
    assertIncludes(stderr, "Expected: 'filesystem'");
    assert.strictEqual(stdout, "");
  });
});
