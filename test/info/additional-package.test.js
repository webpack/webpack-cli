"use strict";

const assert = require("node:assert/strict");
const { join } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../utils/assert");
const { cleanStderr, run } = require("../utils/test-utils");

describe("'-a, --additional-package <value...>' usage", () => {
  it("should work with only one package", async () => {
    const { exitCode, stdout, stderr } = await run(join(__dirname, "../../"), [
      "info",
      "--additional-package",
      "typescript",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "System:");
    assertIncludes(stdout, "Node");
    assertIncludes(stdout, "npm");
    assertIncludes(stdout, "Yarn");
    assertIncludes(stdout, "pnpm");
    assertIncludes(stdout, "typescript");
  });

  it("should work with only one package using '-a' alias", async () => {
    const { exitCode, stdout, stderr } = await run(join(__dirname, "../../"), [
      "info",
      "-a",
      "typescript",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "System:");
    assertIncludes(stdout, "Node");
    assertIncludes(stdout, "npm");
    assertIncludes(stdout, "Yarn");
    assertIncludes(stdout, "pnpm");
    assertIncludes(stdout, "typescript");
  });

  it("should work with multiple packages", async () => {
    const { exitCode, stdout, stderr } = await run(join(__dirname, "../../"), [
      "info",
      "--additional-package",
      "typescript",
      "--additional-package",
      "eslint",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "System:");
    assertIncludes(stdout, "Node");
    assertIncludes(stdout, "npm");
    assertIncludes(stdout, "Yarn");
    assertIncludes(stdout, "pnpm");
    assertIncludes(stdout, "typescript");
    assertIncludes(stdout, "eslint");
    assertIncludes(stdout, "eslint-config-webpack");
  });

  it("should work with multiple packages using '-a' alias", async () => {
    const { exitCode, stdout, stderr } = await run(join(__dirname, "../../"), [
      "info",
      "-a",
      "typescript",
      "-a",
      "eslint",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "System:");
    assertIncludes(stdout, "Node");
    assertIncludes(stdout, "npm");
    assertIncludes(stdout, "Yarn");
    assertIncludes(stdout, "pnpm");
    assertIncludes(stdout, "typescript");
    assertIncludes(stdout, "eslint");
    assertIncludes(stdout, "eslint-config-webpack");
  });

  it("should throw an error on invalid usage", async () => {
    const { exitCode, stdout, stderr } = await run(join(__dirname, "../../"), [
      "info",
      "--additional-package",
    ]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Option '-a, --additional-package <value...>' argument missing");
    assert.strictEqual(stdout, "");
  });
});
