"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { cleanStderr, readFile, run } = require("../../utils/test-utils");

describe("warnings", () => {
  it("should output by default", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.match(stdout, /WARNING/);
    assert.match(stdout, /Error: Can't resolve/);
  });

  it("should exit with non-zero code on --fail-on-warnings flag", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--fail-on-warnings"]);

    assert.strictEqual(exitCode, 1);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.match(stdout, /WARNING/);
    assert.match(stdout, /Error: Can't resolve/);
  });

  it('should output JSON with the "json" flag', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--json"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");

    assert.doesNotThrow(() => JSON.parse(stdout));

    const json = JSON.parse(stdout);

    assert.notStrictEqual(json.hash, undefined);
    assert.strictEqual(json.warnings.length, 2);
    assert.match(json.warnings[0].message, /Can't resolve/);
  });

  it("should store json to a file", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--json", "stats.json"]);

    assert.strictEqual(exitCode, 0);
    assertIncludes(stderr, "stats are successfully stored as json to stats.json");
    assert.strictEqual(stdout, "");
    assert.ok(existsSync(resolve(__dirname, "./stats.json")));

    let data;

    try {
      data = await readFile(resolve(__dirname, "stats.json"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assert.doesNotThrow(() => JSON.parse(data));

    const json = JSON.parse(data);

    assert.notStrictEqual(json.hash, undefined);
    assert.strictEqual(json.warnings.length, 2);
    assert.match(json.warnings[0].message, /Can't resolve/);
  });
});
