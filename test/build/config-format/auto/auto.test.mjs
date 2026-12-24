import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { assertIncludes } from "../../../utils/assert.js";
import { cleanStderr, run } from "../../../utils/test-utils.js";

const __dirname = import.meta.dirname;

describe("auto loading different formats of configuration", () => {
  it("should support configuration (Node.js build-in support)", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.js"], {
      nodeOptions: [],
    });

    assertIncludes(
      stderr,
      "Reparsing as ES module because module syntax was detected. This incurs a performance overhead.",
    );
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/foo.bundle.js")));
  });

  it("should support configuration (Node.js build-in support) with `mjs` extension", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.mjs"], {
      nodeOptions: [],
    });

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/foo.bundle.js")));
  });

  it("should support configuration (Node.js build-in support) with `cjs` extension", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./webpack.config.cjs"], {
      nodeOptions: [],
    });

    assert.strictEqual(cleanStderr(stderr), "");
    assert.ok(stdout);
    assert.strictEqual(exitCode, 0);
    assert.ok(existsSync(resolve(__dirname, "dist/foo.bundle.js")));
  });
});
