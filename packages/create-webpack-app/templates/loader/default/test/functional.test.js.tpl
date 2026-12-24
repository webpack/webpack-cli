const assert = require("node:assert");
const test = require("node:test");
const { runExample } = require("./test-utils");

test("should run with no errors or warnings", async () => {
  const stats = await runExample("simple");
  const { errors, warnings } = stats.toJson({ all: false, errors: true, warnings: true });

  assert.deepStrictEqual([...errors, ...warnings], []);
});

test("should append transformations to JavaScript module", async () => {
  const stats = await runExample("simple");
  const [entryModule] = stats.compilation.entries.get("main").dependencies.map((dependency) =>
    stats.compilation.moduleGraph.getModule(dependency),
  );

  assert.match(entryModule.originalSource().source().toString(), /\* Original Source From Loader/);
});
