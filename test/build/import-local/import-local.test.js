"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, before, describe, it } = require("node:test");
const { assertNotIncludes } = require("../../utils/assert");
const { cleanStderr, run } = require("../../utils/test-utils");

const CLI_PATH = path.resolve(__dirname, "../../../packages/webpack-cli/bin/cli.js");

describe("import local", () => {
  let directory;

  before(() => {
    // A project with its own installation of `webpack-cli`
    directory = fs.mkdtempSync(path.join(os.tmpdir(), "webpack-cli-import-local-"));

    const bin = path.join(directory, "node_modules", "webpack-cli", "bin");

    fs.mkdirSync(bin, { recursive: true });
    fs.writeFileSync(
      path.join(directory, "node_modules", "webpack-cli", "package.json"),
      JSON.stringify({ name: "webpack-cli", main: "bin/cli.js" }),
    );
    fs.writeFileSync(path.join(bin, "cli.js"), 'console.log("local webpack-cli");\n');
  });

  after(() => {
    fs.rmSync(directory, { recursive: true, force: true });
  });

  it("should run the local installation", async () => {
    const { exitCode, stderr, stdout } = await run(directory, ["--version"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.strictEqual(stdout.trim(), "local webpack-cli");
  });

  it("should run using `require()`, as an older global installation does", async () => {
    const execa = await import("execa");
    const { exitCode, stderr, stdout } = await execa.execa(
      process.execPath,
      ["-e", `require(${JSON.stringify(CLI_PATH)})`, "--", "--version"],
      { cwd: directory, reject: false },
    );

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.strictEqual(stdout.trim(), "local webpack-cli");
  });

  it("should skip the local installation when supplied", async () => {
    const { exitCode, stdout } = await run(directory, ["--version"], {
      env: { WEBPACK_CLI_SKIP_IMPORT_LOCAL: true },
    });

    assert.strictEqual(exitCode, 0);
    assert.ok(stdout);
    assertNotIncludes(stdout, "local webpack-cli");
  });

  it("should build without a local installation", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, []);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
  });
});
