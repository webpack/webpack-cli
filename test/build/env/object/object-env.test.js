import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import { execa } from "execa";
import { cleanStderr, run } from "../../../utils/test-utils.js";

const __dirname = import.meta.dirname;

describe("env object", () => {
  it("is able to set env for an object", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);

    const executable = path.join(__dirname, "./dist/main.js");
    const bundledScript = await execa("node", [executable]);

    assert.strictEqual(bundledScript.stdout, "environment is development");
  });
});
