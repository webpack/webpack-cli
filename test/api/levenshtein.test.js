const assert = require("node:assert/strict");
const { before, describe, it } = require("node:test");

// The CLI uses this through the private `WebpackCLI.#distance`; it is exported
// from the module so these unit tests can exercise the algorithm directly.
let distance;

describe("distance", () => {
  before(async () => {
    ({ distance } = await import("../../packages/webpack-cli/lib/webpack-cli.mjs"));
  });

  it("should return 0 for equal strings", () => {
    assert.strictEqual(distance("", ""), 0);
    assert.strictEqual(distance("webpack", "webpack"), 0);
  });

  it("should return the length of the other string when one is empty", () => {
    assert.strictEqual(distance("", "abc"), 3);
    assert.strictEqual(distance("abc", ""), 3);
  });

  it("should not depend on argument order", () => {
    assert.strictEqual(distance("kitten", "sitting"), distance("sitting", "kitten"));
  });

  it("should count single edits", () => {
    assert.strictEqual(distance("server", "serve"), 1);
    assert.strictEqual(distance("test", "tests"), 1);
    assert.strictEqual(distance("cat", "car"), 1);
  });

  it("should compute classic distances", () => {
    assert.strictEqual(distance("kitten", "sitting"), 3);
    assert.strictEqual(distance("flying", "sailing"), 4);
  });

  it("should handle strings longer than 32 characters", () => {
    const a = "a".repeat(40);
    const b = `${"a".repeat(39)}b`;

    assert.strictEqual(distance(a, b), 1);
    assert.strictEqual(distance("a".repeat(40), "b".repeat(40)), 40);
  });

  it("should handle a long string against a much shorter one", () => {
    const long = "abcdefghijklmnopqrstuvwxyz0123456789ABCD";

    assert.strictEqual(long.length, 40);
    assert.strictEqual(distance(long, "abcde"), 35);
    assert.strictEqual(distance("abcde", long), 35);
  });
});
