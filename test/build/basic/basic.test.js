"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { cleanStderr, run } = require("../../utils/test-utils");

describe("bundle command", () => {
  it("should work without command (default command)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, []);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should work without command and options (default command)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--mode", "development"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should work with multiple entries syntax without command (default command)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["./src/index.js", "./src/other.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should work with multiple entries syntax without command with options (default command)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "./src/index.js",
      "./src/other.js",
      "--mode",
      "development",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should work with multiple entries syntax without command with options #2 (default command)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--mode",
      "development",
      "./src/index.js",
      "./src/other.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should work with multiple entries syntax without command with options #3 (default command)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "./src/index.js",
      "./src/other.js",
      "--entry",
      "./src/again.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should work with and override entries from the configuration", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "./src/index.js",
      "./src/other.js",
      "--config",
      "./entry.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it('should work with the "build" alias', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["build"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it('should work with "bundle" alias', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["bundle"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it('should work with the "b" alias', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["b"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it('should work with entries syntax using the "build" alias', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["build", "./src/index.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it('should work with entries syntax using the "bundle" alias', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["bundle", "./src/index.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it('should work with entries syntax using the "b" alias', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["b", "./src/index.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it('should work with multiple entries syntax using the "build" alias', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "build",
      "./src/index.js",
      "./src/other.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it('should work with multiple entries syntax using the "build" alias and options', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "build",
      "./src/index.js",
      "./src/other.js",
      "--mode",
      "development",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it('should work with multiple entries syntax using the "build" alias and options #2', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "build",
      "--mode",
      "development",
      "./src/index.js",
      "./src/other.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  // cSpell:ignore buil
  it('should log error and suggest right name on the "buil" command', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["buil"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Unknown command or entry 'buil'");
    assertIncludes(stderr, "Did you mean 'build' (alias 'bundle, b')?");
    assertIncludes(stderr, "Run 'webpack --help' to see available commands and options");
    assert.strictEqual(stdout, "");
  });

  it("should log supplied config when logging level is log", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--config", "./log.config.js"]);

    assert.strictEqual(exitCode, 0);
    assertIncludes(stderr, "Compiler starting...");
    assertIncludes(stderr, "Compiler is using config: './log.config.js'");
    assertIncludes(stderr, "Compiler finished");
    assert.ok(stdout);
  });

  it("should not enable an option which can only be disabled by default", async () => {
    // `--no-performance` is a value here
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--mode=none",
      "--output-public-path",
      "--no-performance",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr, "");
    assertIncludes(stdout, "compiled successfully");
  });
});
