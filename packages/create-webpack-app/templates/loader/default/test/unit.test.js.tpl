const assert = require("node:assert");
const fs = require("node:fs");
const test = require("node:test");
const loader = require("../src/index.js");
const { getFixture } = require("./test-utils");

test("should keep the source and prepend information about the module", () => {
  const resource = getFixture("simple-file");
  const source = fs.readFileSync(resource, "utf8");
  const context = { loaders: [], resource, request: resource, version: 2, webpack: true };
  const result = loader.call(context, source);

  assert.notStrictEqual(result, source);
  assert.ok(result.endsWith(source));
  assert.match(result, /\* Original Source From Loader/);
});
