import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { execa } from "execa";
import { assertNotIncludes } from "../../utils/assert.js";
import { cleanStderr, run } from "../../utils/test-utils.js";

const __dirname = import.meta.dirname;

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
    const { exitCode, stderr, stdout } = await execa(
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
