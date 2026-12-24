"use strict";

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { normalizeStderr, normalizeStdout, run } = require("../../utils/test-utils");

describe("unknown behaviour", () => {
  it("should log an error if an unknown flag is passed", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--unknown"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log an error if an unknown flag is passed #2", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-u"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log an error if an unknown flag is passed and includes =", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--unknown=foo"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log an error if an unknown flag is passed #3", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-u", "--unknown"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log an error if an unknown flag is passed #4", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-u", "-u"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log an error if an unknown flag is passed #5", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-u", "foo"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it('should log an error if an unknown flag is passed using "bundle" command', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["bundle", "--unknown"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it('should log an error if an unknown flag is passed using "b" command', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["b", "--unknown"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it('should log an error if an unknown flag is passed using "bundle" command #2', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--unknown", "bundle"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it('should log an error if an unknown flag is passed using "info" command', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["info", "--unknown"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it('should log an error if an unknown flag is passed using "i" command', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["i", "--unknown"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log error and respect --color flag", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--unknown", "--color"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(stderr);
    t.assert.snapshot(stdout);
  });

  it("should log error for unknown flag and respect --no-color", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--unknown", "--no-color"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(stderr);
    t.assert.snapshot(stdout);
  });

  it("should log an error if an unknown flag is passed and suggests the closest match to an unknown flag", async (t) => {
    // cSpell:ignore entyr
    const { exitCode, stderr, stdout } = await run(__dirname, ["--entyr", "./a.js"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log an error if an unknown flag is passed and suggests the closest match to an unknown flag #2", async (t) => {
    // cSpell:ignore fileneme
    const { exitCode, stderr, stdout } = await run(__dirname, ["--output-fileneme", "[name].js"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log an error if an unknown flag is passed and suggests the closest match to an unknown flag #3", async (t) => {
    // cSpell:ignore commnjs
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--output-library-auxiliary-comment-commnjs",
    ]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it('should log an error if an unknown flag is passed and suggests the closest match to an unknown flag using "bundle" command', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["bundle", "--entyr", "./a.js"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it('should log an error if an unknown flag is passed and suggests the closest match to an unknown flag using "b" command', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["b", "--entyr", "./a.js"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it('should log an error if an unknown flag is passed and suggests the closest match to an unknown flag using "info" command', async (t) => {
    // cSpell:ignore outpyt
    const { exitCode, stderr, stdout } = await run(__dirname, ["info", "--outpyt"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it('should log an error if an unknown flag is passed and suggests the closest match to an unknown flag using "i" command', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["i", "--outpyt"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log error if an unknown command passed", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["qqq"], true, [], {
      TERM_PROGRAM: false,
    });

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });

  it("should log error and provide suggestion if an unknown command passed", async (t) => {
    // cSpell:ignore serverr
    const { exitCode, stderr, stdout } = await run(__dirname, ["serverr"], true, [], {
      TERM_PROGRAM: false,
    });

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeStdout(stdout));
  });
});
