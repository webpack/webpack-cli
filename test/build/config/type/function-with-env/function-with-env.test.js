"use strict";

const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { describe, it } = require("node:test");
const { assertIncludes } = require("../../../../utils/assert");
const { cleanStderr, isWindows, readFile, run } = require("../../../../utils/test-utils");

describe("function configuration", () => {
  it("should throw when env is not supplied", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--env"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Error: Option '--env <value...>' argument missing");
    assert.strictEqual(stdout, "");
  });

  it("is able to understand a configuration file as a function", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--env", "isProd"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "isProd: true");
    // Should generate the appropriate files
    assert.ok(existsSync(resolve(__dirname, "./dist/prod.js")));
  });

  it("is able to understand a configuration file as a function #2", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--env", "isDev"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "isDev: true");
    // Should generate the appropriate files
    assert.ok(existsSync(resolve(__dirname, "./dist/dev.js")));
  });

  it("supports passing string in env", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--env",
      "environment=production",
      "--env",
      "app.title=Luffy",
      "-c",
      "webpack.env.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "environment: 'production'");
    assertIncludes(stdout, "app: { title: 'Luffy' }");
    // Should generate the appropriate files
    assert.ok(existsSync(resolve(__dirname, "./dist/Luffy.js")));
  });

  it("supports long nested values in env", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--env",
      "file.name.is.this=Atsumu",
      "--env",
      "environment=production",
      "-c",
      "webpack.env.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "environment: 'production'");
    // Should generate the appropriate files
    assert.ok(existsSync(resolve(__dirname, "./dist/Atsumu.js")));
  });

  it("supports multiple equal in a string", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--env",
      "file=name=is=Eren",
      "--env",
      "environment=multipleq",
      "-c",
      "webpack.env.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "environment: 'multipleq'");
    assertIncludes(stdout, "file: 'name=is=Eren'");
    // Should generate the appropriate files
    assert.ok(existsSync(resolve(__dirname, "./dist/name=is=Eren.js")));
  });

  it("supports dot at the end", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--env",
      "name.=Hisoka",
      "--env",
      "environment=dot",
      "-c",
      "webpack.env.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "environment: 'dot'");
    assertIncludes(stdout, "'name.': 'Hisoka'");
    // Should generate the appropriate files
    assert.ok(existsSync(resolve(__dirname, "./dist/Hisoka.js")));
  });

  it("supports dot at the end #2", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--env",
      "name.",
      "--env",
      "environment=dot",
      "-c",
      "webpack.env.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "environment: 'dot'");
    assertIncludes(stdout, "'name.': true");
    // Should generate the appropriate files
    assert.ok(existsSync(resolve(__dirname, "./dist/true.js")));
  });

  it("supports empty string", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--env", "foo=''"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "foo: \"''\"");
    // Should generate the appropriate files
    assert.ok(existsSync(resolve(__dirname, "./dist/empty-string.js")));
  });

  it('supports empty string with multiple "="', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--env", "foo=bar=''"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "foo: \"bar=''\"");
    // Should generate the appropriate files
    assert.ok(existsSync(resolve(__dirname, "./dist/new-empty-string.js")));
  });

  it('supports env variable with "=" at the end', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--env", "foo="]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    // should log foo: undefined
    assertIncludes(stdout, "foo: undefined");
  });

  it('supports env variable with "foo=undefined" at the end', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--env", "foo=undefined"]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    // should log foo: 'undefined'
    assertIncludes(stdout, "foo: 'undefined'");
    // Should generate the appropriate files
    assert.ok(existsSync(resolve(__dirname, "./dist/undefined-foo.js")));
  });

  // macOS/Linux specific syntax
  if (!isWindows) {
    it("supports empty string in shell environment", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--env", "foo=\\'\\'"], {
        shell: true,
      });

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "foo: \"''\"");
      // Should generate the appropriate files
      assert.ok(existsSync(resolve(__dirname, "./dist/empty-string.js")));
    });

    it("should set the variable to undefined if empty string is not escaped in shell environment", async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["--env", "foo=''"], {
        shell: true,
      });

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      assertIncludes(stdout, "foo: undefined");
    });

    it('supports env variable with "=$NON_EXISTENT_VAR" at the end', async () => {
      const { exitCode, stderr, stdout } = await run(
        __dirname,
        ["--env", "foo=$NON_EXISTENT_VAR"],
        {
          shell: true,
        },
      );

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(cleanStderr(stderr), "");
      // should log foo: undefined
      assertIncludes(stdout, "foo: undefined");
    });
  }

  it("is able to understand multiple env flags", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--env",
      "isDev",
      "--env",
      "verboseStats",
      "--env",
      "envMessage",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "verboseStats: true");
    assertIncludes(stdout, "envMessage: true");
    // check that the verbose env is respected
    assertIncludes(stdout, "LOG from webpack");

    let data;

    try {
      data = await readFile(resolve(__dirname, "./dist/dev.js"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    // check if the values from DefinePlugin make it to the compiled code
    assertIncludes(data, "env message present");
  });

  it("is able to understand multiple env flags without extra `--env`", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--env",
      "isDev",
      "verboseStats",
      "envMessage",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "verboseStats: true");
    assertIncludes(stdout, "envMessage: true");
    // check that the verbose env is respected
    assertIncludes(stdout, "LOG from webpack");

    let data;

    try {
      data = await readFile(resolve(__dirname, "./dist/dev.js"), "utf8");
    } catch (error) {
      assert.strictEqual(error, null);
    }

    // check if the values from DefinePlugin make it to the compiled code
    assertIncludes(data, "env message present");
  });

  it("is able to apply last flag with same name", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "--env",
      "name.=foo",
      "--env",
      "name.=baz",
      "--env",
      "environment=dot",
      "-c",
      "webpack.env.config.js",
    ]);

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(cleanStderr(stderr), "");
    assertIncludes(stdout, "'name.': 'baz'");
    // Should generate the appropriate files
    assert.ok(existsSync(resolve(__dirname, "./dist/baz.js")));
  });
});
