import assert from "node:assert/strict";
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
});
