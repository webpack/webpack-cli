import assert from "node:assert/strict";
import { describe, it } from "node:test";
import CLI from "../../packages/webpack-cli/lib/webpack-cli.mjs";

describe("capitalizeFirstLetter", () => {
  it("should capitalize first letter", () => {
    const cli = new CLI();

    assert.strictEqual(cli.capitalizeFirstLetter("webpack"), "Webpack");
  });

  it("should return an empty string on passing a empty string value", () => {
    const cli = new CLI();

    assert.strictEqual(cli.capitalizeFirstLetter(""), "");
  });
});
