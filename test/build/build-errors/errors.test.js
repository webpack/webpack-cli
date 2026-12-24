"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { cleanStderr, readFile, run } = require("../../utils/test-utils");

describe("errors", () => {
  it("should output by default", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname);

    assert.strictEqual(exitCode, 1);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.match(stdout, /ERROR/);
    assert.match(stdout, /Error: Can't resolve/);
  });

  it('should output JSON with the "json" flag', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--json"]);

    assert.strictEqual(exitCode, 1);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.doesNotThrow(() => JSON.parse(stdout));

    const json = JSON.parse(stdout);

    assert.notStrictEqual(json.hash, undefined);
    assert.strictEqual(json.errors.length, 1);
    assert.match(json.errors[0].message, /Can't resolve/);
  });

  it("should store json to a file", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--json", "stats.json"]);

    assert.strictEqual(exitCode, 1);
    assertIncludes(stderr, "stats are successfully stored as json to stats.json");
    assert.strictEqual(stdout, "");

    let data;

    try {
      data = await readFile(resolve(__dirname, "stats.json"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    assert.doesNotThrow(() => JSON.parse(data));

    const json = JSON.parse(data);

    assert.notStrictEqual(json.hash, undefined);
    assert.strictEqual(json.errors.length, 1);
    assert.match(json.errors[0].message, /Can't resolve/);
  });
});
