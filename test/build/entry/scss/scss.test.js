const { run } = require("../../../utils/test-utils");

describe("entry point", () => {
  it("should support SCSS files", async () => {
    const { exitCode, stdout } = await run(__dirname);

    expect(exitCode).toBe(0);
    expect(stdout).toContain("home.scss");
    expect(stdout).toContain("home.js");
    expect(stdout).toContain("home.css");
  });
});
