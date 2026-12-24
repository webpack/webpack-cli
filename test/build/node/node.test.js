"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../utils/assert");
const { cleanStderr, run } = require("../../utils/test-utils");

describe("node flags", () => {
  it("is able to pass the options flags to node js", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--output-path", "./bin"], {
      nodeOptions: [
        `--require=${resolve(__dirname, "bootstrap.js")}`,
        `--require=${resolve(__dirname, "bootstrap2.js")}`,
      ],
    });

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "---from bootstrap.js---");
    assertIncludes(stdout, "---from bootstrap2.js---");
  });

  it("throws an error on supplying unknown flags", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [], {
      nodeOptions: ["--unknown"],
    });

    assert.notStrictEqual(exitCode, 0);
    assertIncludes(stderr, "bad option");
    assert.strictEqual(stdout, "");
  });

  it("throws an error if no values were supplied with --max-old-space-size", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [], {
      nodeOptions: ["--max-old-space-size"],
    });

    assert.notStrictEqual(exitCode, 0);
    assertIncludes(stderr, "value for flag --max-old-space-size");
    assert.strictEqual(stdout, "");
  });

  it("throws an error if an illegal value was supplied with --max-old-space-size", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [], {
      nodeOptions: ["--max_old_space_size=1024a"],
    });

    assert.notStrictEqual(exitCode, 0);
    assertIncludes(
      stderr,
      "Error: illegal value for flag --max_old_space_size=1024a of type size_t",
    );
    assert.strictEqual(stdout, "");
  });
});
