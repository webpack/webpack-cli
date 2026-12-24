"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../utils/assert");
const { cleanStderr, run } = require("../../../utils/test-utils");

describe("functional config", () => {
  it("should build and not throw error with single configuration", async () => {
    const { stderr, stdout, exitCode } = await run(__dirname, [
      "--config",
      resolve(__dirname, "single-webpack.config.js"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "./src/index.js");
    assert.ok(existsSync(resolve(__dirname, "./dist/single.js")));
  });

  it("should build and not throw error with async single configuration", async () => {
    const { stderr, stdout, exitCode } = await run(__dirname, [
      "--config",
      resolve(__dirname, "async-single-webpack.config.js"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "./src/index.js");
    assert.ok(existsSync(resolve(__dirname, "./dist/async-single.js")));
  });

  it("should build and not throw errors with multiple configurations", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      resolve(__dirname, "multi-webpack.config.js"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "first");
    assertIncludes(stdout, "second");
    assert.ok(existsSync(resolve(__dirname, "./dist/multi-first.js")));
    assert.ok(existsSync(resolve(__dirname, "./dist/multi-second.js")));
  });

  it("should build and not throw errors with async multiple configurations", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      resolve(__dirname, "async-multi-webpack.config.js"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "first");
    assertIncludes(stdout, "second");
    assert.ok(existsSync(resolve(__dirname, "./dist/multi-async-first.js")));
    assert.ok(existsSync(resolve(__dirname, "./dist/multi-async-second.js")));
  });

  it("should build and not throw errors with promise configuration", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      resolve(__dirname, "promise.webpack.config.js"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "./src/index.js");
    assert.ok(existsSync(resolve(__dirname, "./dist/promise-single.js")));
  });

  it("should build and not throw errors with env configuration", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      resolve(__dirname, "env.config.js"),
      "--env=name=env",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "./src/index.js");
    assert.ok(existsSync(resolve(__dirname, "./dist/env-single.js")));
  });

  it("should build and not throw errors with async env configuration", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      resolve(__dirname, "async-env.config.js"),
      "--env=name=env",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "./src/index.js");
    assert.ok(existsSync(resolve(__dirname, "./dist/async-env-single.js")));
  });

  it("should build and not throw errors with function each multiple configurations", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      resolve(__dirname, "function-each-multi-webpack.config.js"),
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "first");
    assertIncludes(stdout, "second");
    assert.ok(existsSync(resolve(__dirname, "./dist/function-each-first.js")));
    assert.ok(existsSync(resolve(__dirname, "./dist/function-each-second.js")));
  });
});
