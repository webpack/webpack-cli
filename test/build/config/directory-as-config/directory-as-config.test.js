"use strict";

const { run } = require("../../../utils/test-utils");

describe("config path points at a directory", () => {
  it("should fail with a clear error instead of requiring the directory's index.js", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["-c", "./config-dir"]);

    expect(exitCode).toBe(2);
    expect(stderr).toContain("Failed to load './config-dir' config");
    expect(stderr).toContain("directory");
    expect(stderr).not.toContain("ERR_UNSUPPORTED_DIR_IMPORT");
    expect(stdout).toBeFalsy();
  });
});
