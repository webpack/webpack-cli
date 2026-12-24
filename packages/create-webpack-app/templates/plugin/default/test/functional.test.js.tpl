const assert = require("node:assert");
const test = require("node:test");
const { runExample } = require("./test-utils");

test("should run with no errors or warnings", async () => {
  const stats = await runExample("simple");
  const { errors, warnings } = stats.toJson({ all: false, errors: true, warnings: true });

  assert.deepStrictEqual([...errors, ...warnings], []);
});
