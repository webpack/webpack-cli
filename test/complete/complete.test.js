"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { describe, it } = require("node:test");
const { pathToFileURL } = require("node:url");
const { assertIncludes, assertNotIncludes } = require("../utils/assert");
const { cleanStderr, run } = require("../utils/test-utils");

// Hides `@bomb.sh/tab` from the CLI, the way a project that never installed the
// optional package sees it.
const withoutParser = {
  nodeOptions: [
    `--import=${pathToFileURL(path.resolve(__dirname, "no-completion-parser.mjs")).href}`,
  ],
};

const parseCompletions = (stdout) =>
  stdout
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line && !line.startsWith(":"))
    .map((line) => line.split("\t", 1)[0]);

describe("complete", () => {
  it("should generate a zsh completion script", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["complete", "zsh"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "webpack");
    assertIncludes(stdout, "complete");
  });

  it("should generate a bash completion script", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["complete", "bash"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "webpack");
  });

  it("should suggest commands", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["complete", "--", ""]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");

    const suggestions = parseCompletions(stdout);

    for (const item of ["build", "watch", "serve", "info"]) {
      assertIncludes(suggestions, item);
    }
  });

  it("should suggest option values for --mode", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "complete",
      "--",
      "build",
      "--mode=",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");

    const suggestions = parseCompletions(stdout);

    for (const item of ["development", "production", "none"]) {
      assertIncludes(suggestions, item);
    }
  });

  it("should suggest option values for info --output", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "complete",
      "--",
      "info",
      "--output=",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");

    const suggestions = parseCompletions(stdout);

    for (const item of ["json", "markdown"]) {
      assertIncludes(suggestions, item);
    }
  });

  it("should expand a partial command to a single suggestion", async () => {
    // `webpack b<TAB>` has to offer `build` alone, so the shell writes it out;
    // suggesting the alias `b` next to it would leave the word as typed.
    for (const [typed, command] of [
      ["b", "build"],
      ["w", "watch"],
      ["s", "serve"],
      ["i", "info"],
    ]) {
      const { exitCode, stderr, stdout } = await run(__dirname, ["complete", "--", typed]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assert.deepStrictEqual(parseCompletions(stdout), [command]);
    }
  });

  it("should suggest the same options for a command alias", async () => {
    const { stdout: canonical } = await run(__dirname, ["complete", "--", "build", "--"]);

    for (const alias of ["b", "bundle"]) {
      const { exitCode, stderr, stdout } = await run(__dirname, ["complete", "--", alias, "--"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assert.deepStrictEqual(parseCompletions(stdout), parseCompletions(canonical));
    }
  });

  it("should suggest option values for a command alias", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["complete", "--", "b", "--mode="]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    for (const item of ["development", "production", "none"]) {
      assertIncludes(parseCompletions(stdout), item);
    }
  });

  it("should stay silent for a completion request without the parser", async () => {
    const { exitCode, stderr, stdout } = await run(
      __dirname,
      ["complete", "--", "build", "--"],
      withoutParser,
    );

    // A shell asks for this on every keypress, so it must print nothing at all.
    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stdout, "");
    assert.strictEqual(cleanStderr(stderr), "");
  });

  it("should ask to install the parser when generating a script", async () => {
    const { exitCode, stderr } = await run(__dirname, ["complete", "zsh"], withoutParser);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "@bomb.sh/tab");
  });

  it("should suggest option values for build --progress", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "complete",
      "--",
      "build",
      "--progress=",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    for (const item of ["profile"]) {
      assertIncludes(parseCompletions(stdout), item);
    }
  });

  it("should suggest option values for version --output", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "complete",
      "--",
      "version",
      "--output=",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    for (const item of ["json", "markdown"]) {
      assertIncludes(parseCompletions(stdout), item);
    }
  });

  it("should suggest option values for --help", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["complete", "--", "--help="]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    for (const item of ["verbose"]) {
      assertIncludes(parseCompletions(stdout), item);
    }
  });

  it("should suggest shells for the complete command", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["complete", "--", "complete", ""]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    for (const item of ["zsh", "bash", "fish", "powershell"]) {
      assertIncludes(parseCompletions(stdout), item);
    }
  });

  it("should suggest global options after a command", async () => {
    for (const command of ["build", "serve", "help"]) {
      const { exitCode, stderr, stdout } = await run(__dirname, ["complete", "--", command, "--"]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      for (const item of ["--color", "--no-color", "--help"]) {
        assertIncludes(parseCompletions(stdout), item);
      }
    }
  });

  it("should not suggest aliases as commands", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["complete", "--", ""]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");

    const suggestions = parseCompletions(stdout);

    for (const item of ["build", "watch", "serve"]) {
      assertIncludes(suggestions, item);
    }

    for (const alias of ["b", "bundle", "w", "s", "server"]) {
      assertNotIncludes(suggestions, alias);
    }
  });

  it("should suggest flags for the build command", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["complete", "--", "build", "--"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");

    const suggestions = parseCompletions(stdout);

    for (const item of ["--mode", "--config", "--entry"]) {
      assertIncludes(suggestions, item);
    }
  });
});
