const assert = require("node:assert/strict");
const { before, describe, it } = require("node:test");

let CLI;

describe("capitalizeFirstLetter", () => {
  before(async () => {
    ({ default: CLI } = await import("../../packages/webpack-cli/lib/webpack-cli.mjs"));
  });

  it("should capitalize first letter", () => {
    const cli = new CLI();

    assert.strictEqual(cli.capitalizeFirstLetter("webpack"), "Webpack");
  });

  it("should return an empty string on passing a empty string value", () => {
    const cli = new CLI();

    assert.strictEqual(cli.capitalizeFirstLetter(""), "");
  });
});
