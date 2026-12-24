"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../../utils/assert");
const { cleanStderr, readFile, run } = require("../../../utils/test-utils");

describe("entry flag", () => {
  it("should resolve the path to src/index.cjs", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--entry", "./src/index.cjs"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });

  it("should load ./src/a.js as entry", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--entry", "./src/a.js"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.ok(existsSync(resolve(__dirname, "./dist/main.js")));

    let data;

    try {
      data = await readFile(resolve(__dirname, "./dist/main.js"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assertIncludes(data, "Hello from a.js");
    assertNotIncludes(data, "Hello from index.cjs");
  });

  it("should resolve the path to /src/a.js as ./src/a.js", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--entry", "/src/a.js"]);
    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.ok(existsSync(resolve(__dirname, "./dist/main.js")));

    let data;

    try {
      data = await readFile(resolve(__dirname, "./dist/main.js"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assertIncludes(data, "Hello from a.js");
    assertNotIncludes(data, "Hello from index.cjs");
  });

  it("should throw error for invalid entry file", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--entry", "./src/test.js"]);

    assert.strictEqual(exitCode, 1);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "Module not found: Error: Can't resolve");
  });

  it("should reset the `entry` option when the `--entry-reset` is used", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "entry.config.js",
      "--entry-reset",
      "--entry",
      "./src/a.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "{ main: { import: [ './src/a.js' ] } }");
    assert.ok(existsSync(resolve(__dirname, "./dist/main.js")));

    let data;

    try {
      data = await readFile(resolve(__dirname, "./dist/main.js"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assertIncludes(data, "Hello from a.js");
    assertNotIncludes(data, "Hello from index.cjs");
  });

  it("should push ./src/a.js to the entry when --entry-reset is not used", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "entry.config.js",
      "--entry",
      "./src/a.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "{ main: { import: [ './src/index.cjs', './src/a.js' ] } }");

    let data;

    try {
      data = await readFile(resolve(__dirname, "./dist/main.js"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assertIncludes(data, "Hello from a.js");
    assertIncludes(data, "Hello from index.cjs");
  });

  it("should resolve the path to /src/a.js as ./src/a.js with entry reset", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "entry.config.js",
      "--entry-reset",
      "--entry",
      "/src/a.js",
    ]);
    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.ok(existsSync(resolve(__dirname, "./dist/main.js")));

    let data;

    try {
      data = await readFile(resolve(__dirname, "./dist/main.js"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assertIncludes(data, "Hello from a.js");
    assertNotIncludes(data, "Hello from index.cjs");
  });

  it("should allow adding multiple entries with --entry-reset", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "entry.config.js",
      "--entry-reset",
      "--entry",
      "./src/a.js",
      "--entry",
      "./src/index.cjs",
    ]);
    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "{ main: { import: [ './src/a.js', './src/index.cjs' ] } }");
    assert.ok(existsSync(resolve(__dirname, "./dist/main.js")));

    let data;

    try {
      data = await readFile(resolve(__dirname, "./dist/main.js"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assertIncludes(data, "Hello from a.js");
    assertIncludes(data, "Hello from index.cjs");
  });

  it("should throw error if same entry is used via --entry without using --entry-reset", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "entry.config.js",
      "--entry",
      "./src/index.cjs",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(
      stderr,
      "configuration.entry should not contain the item './src/index.cjs' twice",
    );
    assert.strictEqual(stdout, "");
  });

  it("should throw error for invalid entry file with --entry-reset", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--config",
      "entry.config.js",
      "--entry-reset",
      "--entry",
      "./src/test.js",
    ]);

    assert.strictEqual(exitCode, 1);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "Module not found: Error: Can't resolve");
  });
});
