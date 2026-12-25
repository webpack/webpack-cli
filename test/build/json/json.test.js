"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes, assertNotIncludes } = require("../../utils/assert");
const { cleanStderr, readFile, run } = require("../../utils/test-utils");

const successMessage = "stats are successfully stored as json to stats.json";

describe("json", () => {
  it("should work and output json stats", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--json"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.doesNotThrow(() => JSON.parse(stdout));
    assert.notStrictEqual(JSON.parse(stdout).hash, undefined);
  });

  it("should work and store json to a file", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--json", "stats.json"]);

    assert.strictEqual(exitCode, 0);
    assertIncludes(stderr, successMessage);
    assert.strictEqual(stdout, "");
    assert.ok(existsSync(resolve(__dirname, "./stats.json")));

    let data;

    try {
      data = await readFile(resolve(__dirname, "stats.json"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assert.ok(JSON.parse(data).hash);
    assert.ok(JSON.parse(data).version);
    assert.ok(JSON.parse(data).time);
    assert.doesNotThrow(() => JSON.parse(data));
  });

  it("should work and store json to a file and respect --color flag", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--json", "stats.json", "--color"]);

    assert.strictEqual(exitCode, 0);
    assertIncludes(stderr, `\u001B[32m${successMessage}`);
    assert.strictEqual(stdout, "");
    assert.ok(existsSync(resolve(__dirname, "./stats.json")));

    let data;

    try {
      data = await readFile(resolve(__dirname, "stats.json"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assert.ok(JSON.parse(data).hash);
    assert.ok(JSON.parse(data).version);
    assert.ok(JSON.parse(data).time);
    assert.doesNotThrow(() => JSON.parse(data));
  });

  it("should work and store json to a file and respect --no-color", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--json",
      "stats.json",
      "--no-color",
    ]);

    assert.strictEqual(exitCode, 0);
    assertNotIncludes(stderr, `\u001B[32m${successMessage}`);
    assertIncludes(stderr, `${successMessage}`);
    assert.strictEqual(stdout, "");
    assert.ok(existsSync(resolve(__dirname, "./stats.json")));

    let data;

    try {
      data = await readFile(resolve(__dirname, "stats.json"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assert.ok(JSON.parse(data).hash);
    assert.ok(JSON.parse(data).version);
    assert.ok(JSON.parse(data).time);
    assert.doesNotThrow(() => JSON.parse(data));
  });

  it('should work using the "-j" option (alias)', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-j"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.doesNotThrow(() => JSON.parse(stdout));
    assert.notStrictEqual(JSON.parse(stdout).hash, undefined);
  });

  it('should work and output json stats with the "--progress" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--json", "--progress"]);

    assert.strictEqual(exitCode, 0);
    assertIncludes(stderr, "webpack.Progress");
    assert.doesNotThrow(() => JSON.parse(stdout));
    assert.notStrictEqual(JSON.parse(stdout).hash, undefined);
  });

  it('should work and store json to a file with the "--progress" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--json",
      "stats.json",
      "--progress",
    ]);

    assert.strictEqual(exitCode, 0);
    assertIncludes(stderr, "webpack.Progress");
    assertIncludes(stderr, successMessage);
    assert.strictEqual(stdout, "");
    assert.ok(existsSync(resolve(__dirname, "./stats.json")));

    let data;

    try {
      data = await readFile(resolve(__dirname, "stats.json"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assert.ok(JSON.parse(data).hash);
    assert.ok(JSON.parse(data).version);
    assert.ok(JSON.parse(data).time);
    assert.doesNotThrow(() => JSON.parse(data));
  });

  it("should work and output json stats with cli logs", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--json",
      "--config",
      "logging.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assertIncludes(stderr, "Compiler starting...");
    assertIncludes(stderr, "Compiler finished");
    assert.doesNotThrow(() => JSON.parse(stdout));
    assert.notStrictEqual(JSON.parse(stdout).hash, undefined);
  });

  it("should work and store json to a file with cli logs", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--json",
      "stats.json",
      "--config",
      "logging.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assertIncludes(stderr, "Compiler starting...");
    assertIncludes(stderr, "Compiler finished");
    assertIncludes(stderr, successMessage);
    assert.strictEqual(stdout, "");
    assert.ok(existsSync(resolve(__dirname, "./stats.json")));

    let data;

    try {
      data = await readFile(resolve(__dirname, "stats.json"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assert.ok(JSON.parse(data).hash);
    assert.ok(JSON.parse(data).version);
    assert.ok(JSON.parse(data).time);
    assert.doesNotThrow(() => JSON.parse(data));
  });

  it("should fail when stats can't be written", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--json", "src"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "EISDIR");
    assert.strictEqual(stdout, "");
  });
});
