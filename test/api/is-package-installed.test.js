const assert = require("node:assert/strict");
const { before, beforeEach, describe, it } = require("node:test");

let CLI;

describe("isPackageInstalled", () => {
  before(async () => {
    ({ default: CLI } = await import("../../packages/webpack-cli/lib/webpack-cli.mjs"));
  });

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
});
