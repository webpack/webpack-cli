import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, it } from "node:test";
import CLI from "../../packages/webpack-cli/lib/webpack-cli.mjs";

describe("isPackageInstalled", () => {
  let cli;

  beforeEach(() => {
    cli = new CLI();
  });

  it("should return true for installed package", async () => {
    assert.strictEqual(await cli.isPackageInstalled("webpack"), true);
  });

  it("should return false for uninstalled package", async () => {
    assert.strictEqual(await cli.isPackageInstalled("unknown"), false);
  });

  it("should return true for a package without an entry point", async () => {
    // The package has only types
    assert.strictEqual(await cli.isPackageInstalled("@types/node"), true);
  });

  it("should return true for a package in a global directory", async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "webpack-cli-global-paths-"));

    fs.mkdirSync(path.join(directory, "global-package"));
    Module.globalPaths.push(directory);

    try {
      assert.strictEqual(await cli.isPackageInstalled("global-package"), true);
      assert.strictEqual(await cli.isPackageInstalled("unknown"), false);
    } finally {
      Module.globalPaths.pop();
      fs.rmSync(directory, { recursive: true });
    }
  });

  it("should leave the check to Yarn Plug'n'Play", async () => {
    Object.defineProperty(process.versions, "pnp", { value: "3", configurable: true });

    try {
      assert.strictEqual(await cli.isPackageInstalled("unknown"), true);
    } finally {
      delete process.versions.pnp;
    }
  });
});
