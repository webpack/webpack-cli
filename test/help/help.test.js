"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { describe, it } = require("node:test");
const { pathToFileURL } = require("node:url");
const { stripVTControlCharacters } = require("node:util");
const webpack = require("webpack");
const { schema: devServerSchema } = require("webpack-dev-server");
const { assertIncludes, assertNotIncludes } = require("../utils/assert");
const { normalizeStderr, normalizeStdout, run } = require("../utils/test-utils");

const webpackArguments = webpack.cli.getArguments();
const devServerArguments = webpack.cli.getArguments(devServerSchema);

/**
 * Replace what the installed webpack and webpack-dev-server define (their descriptions, values
 * and lists of options), so their updates don't change the snapshots. Only the exact text of the
 * installed version is replaced, so a wrong output still fails.
 * @param {string} stdout stdout of a help command
 * @param {boolean=} isVerbose true when the output lists every webpack option
 * @returns {string} normalized stdout
 */
const normalizeHelp = (stdout, isVerbose = false) => {
  // `normalizeStdout` takes the text after " at " in a description for a stack trace
  const output = stripVTControlCharacters(stdout);
  const [, helpOption] = /^⬡ --(\S+)$/m.exec(output) || [];
  const collapsed = new Set();
  const result = [];

  for (const line of output.split("\n")) {
    const [, option = helpOption] = /^ {2}(?:-\w, )?--([\w-]+)/.exec(line) || [];
    const find = (args) => args[option] || args[option?.replace(/^no-/, "")];
    const webpackArgument = find(webpackArguments);
    const argument = webpackArgument || find(devServerArguments);

    if (!argument) {
      result.push(line);
      continue;
    }

    const owner = webpackArgument ? "webpack" : "webpack-dev-server";

    if (option !== helpOption && (isVerbose || !webpackArgument)) {
      if (!collapsed.has(owner)) result.push(`  <${owner} options>`);

      collapsed.add(owner);
      continue;
    }

    const values = argument.configs
      .flatMap((config) => config.values || [])
      .map((value) => (typeof value === "string" ? `'${value}'` : value))
      .join(" | ");

    result.push(
      line
        .replace(argument.description, () => "<description>")
        .replace(`Possible values: ${values}`, () => "Possible values: <values>"),
    );
  }

  // The longest collapsed option sets the width of the first column
  return (
    collapsed.size > 0 ? result.map((line) => line.replace(/(\S) {2,}/, "$1  ")) : result
  ).join("\n");
};

/**
 * @param {string} stdout stdout of a help command
 * @param {Record<string, object>} args arguments to look for
 * @returns {string[]} flags of these arguments as they are listed, e.g. `--devtool <value>`
 */
const getListedFlags = (stdout, args) =>
  stripVTControlCharacters(stdout)
    .matchAll(/^ {2}(?:-\w, )?(--([\w-]+)(?: [<[]\S+)?)/gm)
    .filter(([, , name]) => args[name] || args[name.replace(/^no-/, "")])
    .map(([, flag]) => flag)
    .toArray()
    .toSorted();

/**
 * @param {Record<string, object>} args arguments of the installed version
 * @returns {string[]} flags which have to be listed for these arguments
 */
const getExpectedFlags = (args) =>
  Object.entries(args)
    .flatMap(([name, { configs }]) => {
      const accepts = new Set(
        configs.flatMap(({ type, values }) => {
          if (type === "boolean") return [true, false];
          if (type === "reset") return true;
          if (type !== "enum") return "value";

          return values.map((value) => (typeof value === "boolean" ? value : "value"));
        }),
      );
      const value = configs.some(({ multiple }) => multiple) ? "value..." : "value";
      const flags = [];

      if (accepts.has("value")) {
        flags.push(accepts.has(true) ? `--${name} [${value}]` : `--${name} <${value}>`);
      } else if (accepts.has(true)) {
        flags.push(`--${name}`);
      }

      if (accepts.has(false)) flags.push(`--no-${name}`);

      return flags;
    })
    .toSorted();

const nodeOptions = [`--import=${pathToFileURL(path.resolve(__dirname, "./set-blocking.js"))}`];

describe("help", () => {
  it('should show help information using the "--help" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "--help" option with the "verbose" value', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "verbose"], {
      nodeOptions,
    });

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    // Since the output file is very large, let's make sure we have a header and footer.
    t.assert.snapshot(
      `${normalizeStdout(stdout.slice(0, 145))}\n...\n${normalizeStdout(stdout.slice(-132))}`,
    );
  });

  it('should show help information using the "--help" option with the "verbose" value #2', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help=verbose"], {
      nodeOptions,
    });

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(
      `${normalizeStdout(stdout.slice(0, 145))}\n...\n${normalizeStdout(stdout.slice(-132))}`,
    );
  });

  it("should show help information using command syntax", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show the same information using the "--help" option and command syntax', async (t) => {
    const {
      exitCode: exitCodeFromOption,
      stderr: stderrFromOption,
      stdout: stdoutFromOption,
    } = await run(__dirname, ["--help"]);
    const {
      exitCode: exitCodeFromCommandSyntax,
      stderr: stderrFromCommandSyntax,
      stdout: stdoutFromCommandSyntax,
    } = await run(__dirname, ["help"]);

    assert.strictEqual(exitCodeFromOption, 0);
    assert.strictEqual(exitCodeFromCommandSyntax, 0);
    t.assert.snapshot(normalizeStderr(stderrFromOption));
    t.assert.snapshot(normalizeStderr(stderrFromCommandSyntax));
    assert.strictEqual(stdoutFromOption, stdoutFromCommandSyntax);
    t.assert.snapshot(normalizeHelp(stdoutFromOption));
    t.assert.snapshot(normalizeHelp(stdoutFromCommandSyntax));
  });

  it('should show help information and respect the "--color" flag using the "--help" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "--color"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "\u001B[1m");
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information and respect the "--no-color" flag using the "--help" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "--no-color"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  const commands = [
    {
      name: "info",
      alias: "i",
    },
    {
      name: "configtest",
      alias: "t",
    },
    {
      name: "watch",
      alias: "w",
    },
    {
      name: "serve",
      alias: ["server", "s"],
    },
    {
      name: "build",
      alias: "b",
    },
  ];

  for (const { name, alias } of commands) {
    it(`should show help information for '${name}' command using the "--help" option`, async (t) => {
      const { exitCode, stderr, stdout } = await run(__dirname, [name, "--help"], {
        nodeOptions,
      });

      assert.strictEqual(exitCode, 0);
      t.assert.snapshot(normalizeStderr(stderr));
      t.assert.snapshot(normalizeHelp(stdout));
    });

    it(`should show help information for '${name}' command using the "--help verbose" option`, async (t) => {
      const { exitCode, stderr, stdout } = await run(__dirname, [name, "--help", "verbose"], {
        nodeOptions,
      });

      assert.strictEqual(exitCode, 0);
      t.assert.snapshot(normalizeStderr(stderr));
      t.assert.snapshot(normalizeHelp(stdout, true));
    });

    it(`should show help information for '${name}' command using command syntax`, async (t) => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["help", name], {
        nodeOptions,
      });

      assert.strictEqual(exitCode, 0);
      t.assert.snapshot(normalizeStderr(stderr));
      t.assert.snapshot(normalizeHelp(stdout));
    });

    it(`should show help information for '${name}' and respect the "--color" flag using the "--help" option`, async (t) => {
      const { exitCode, stderr, stdout } = await run(__dirname, [name, "--help", "--color"], {
        nodeOptions,
      });

      assert.strictEqual(exitCode, 0);
      t.assert.snapshot(normalizeStderr(stderr));
      assertIncludes(stdout, "\u001B[1m");
      t.assert.snapshot(normalizeHelp(stdout));
    });

    it(`should show help information for '${name}' and respect the "--no-color" flag using the "--help" option`, async (t) => {
      const { exitCode, stderr, stdout } = await run(__dirname, [name, "--help", "--no-color"], {
        nodeOptions,
      });

      assert.strictEqual(exitCode, 0);
      t.assert.snapshot(normalizeStderr(stderr));
      assertNotIncludes(stdout, "\u001B[1m");
      t.assert.snapshot(normalizeHelp(stdout));
    });

    const aliases = Array.isArray(alias) ? alias : [alias];

    for (const alias of aliases) {
      it(`should show help information for '${alias}' command using the "--help" option`, async (t) => {
        const { exitCode, stderr, stdout } = await run(__dirname, [alias, "--help"], {
          nodeOptions,
        });

        assert.strictEqual(exitCode, 0);
        t.assert.snapshot(normalizeStderr(stderr));
        t.assert.snapshot(normalizeHelp(stdout));
      });

      it(`should show help information for '${alias}' command using the "--help verbose" option`, async (t) => {
        const { exitCode, stderr, stdout } = await run(__dirname, [alias, "--help", "verbose"], {
          nodeOptions,
        });

        assert.strictEqual(exitCode, 0);
        t.assert.snapshot(normalizeStderr(stderr));
        t.assert.snapshot(normalizeHelp(stdout, true));
      });

      it(`should show help information for '${alias}' command using command syntax`, async (t) => {
        const { exitCode, stderr, stdout } = await run(__dirname, ["help", alias], {
          nodeOptions,
        });

        assert.strictEqual(exitCode, 0);
        t.assert.snapshot(normalizeStderr(stderr));
        t.assert.snapshot(normalizeHelp(stdout));
      });
    }
  }

  it("should list every option of the installed webpack-dev-server for the 'serve' command", async () => {
    const { exitCode, stdout } = await run(__dirname, ["serve", "--help"], { nodeOptions });

    assert.strictEqual(exitCode, 0);
    assert.deepStrictEqual(
      getListedFlags(stdout, devServerArguments),
      getExpectedFlags(devServerArguments),
    );
  });

  it("should list every option of the installed webpack for the 'build' command using the \"--help verbose\" option", async () => {
    const { exitCode, stdout } = await run(__dirname, ["build", "--help", "verbose"], {
      nodeOptions,
    });

    assert.strictEqual(exitCode, 0);
    assert.deepStrictEqual(
      getListedFlags(stdout, webpackArguments),
      getExpectedFlags(webpackArguments),
    );
  });

  it("should show help information with options for sub commands", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["info", "--help"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information and taking precedence when "--help" and "--version" option using together', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "--version"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help --mode" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--mode"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help --target" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--target"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help --stats" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--stats"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help --cache-type" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--cache-type"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help --cache-type" option when using serve', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "serve", "--cache-type"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help --server-type" option when using serve', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "serve", "--server-type"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help --output-chunk-format" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--output-chunk-format"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help --no-stats" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--no-stats"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help serve --mode" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "serve", "--mode"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help --color" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--color"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "\u001B[1m");
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help --no-color" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--no-color"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help serve --color" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "serve", "--color"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    assertIncludes(stdout, "\u001B[1m");
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help serve --no-color" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "serve", "--no-color"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help --version" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--version"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should show help information using the "help -v" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "-v"]);

    assert.strictEqual(exitCode, 0);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should log error for invalid command using the "--help" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "myCommand"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should log error for invalid command using the "--help" option #2', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--flag", "--help"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should log error for invalid command using the "--help" option #3', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["serve", "--flag", "--help"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it("should log error for unknown command using command syntax", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "myCommand"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it("should log error for unknown command using command syntax #2", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "verbose"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it("should log error for unknown option using command syntax #2", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--made"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it("should log error for unknown option using command syntax #3", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "serve", "--made"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it("should log error for unknown option using command syntax #4", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "bui", "--mode"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it("should log error for invalid command using command syntax #3", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--mode", "serve"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it("should log error for invalid command using command syntax #4", async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "help",
      "serve",
      "--mode",
      "--mode",
    ]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should log error for invalid flag with the "--help" option', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "--my-flag"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should log error for invalid flag with the "--help" option #2', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "init", "info"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(normalizeStderr(stderr));
    t.assert.snapshot(normalizeHelp(stdout));
  });

  it('should log error for invalid flag with the "--help" option #3', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help="]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(stderr);
    assert.strictEqual(stdout, "");
  });

  it('should log error for invalid flag with the "--help" option #4', async (t) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "unknown", "--unknown"]);

    assert.strictEqual(exitCode, 2);
    t.assert.snapshot(stderr);
    assert.strictEqual(stdout, "");
  });

  for (const [args, page] of [
    ["--context", "entry-context"],
    ["--watch-options-poll", "watch"],
    ["--bail", "other-options"],
    ["--no-performance", "performance"],
    ["serve --port", "dev-server"],
  ]) {
    it(`should link to the documentation of the '${args}' option`, async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["help", ...args.split(" ")]);

      assert.strictEqual(exitCode, 0);
      assert.strictEqual(stderr, "");
      assertIncludes(stdout, `Documentation: https://webpack.js.org/configuration/${page}/`);
    });
  }

  it("should link to the general documentation of an option without a known page", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--new-option"], {
      env: { WEBPACK_PACKAGE: path.resolve(__dirname, "./webpack-with-new-option.js") },
    });

    assert.strictEqual(exitCode, 0);
    assert.strictEqual(stderr, "");
    assert.match(
      stripVTControlCharacters(stdout),
      /Documentation: https:\/\/webpack\.js\.org\/configuration\/$/m,
    );
  });

  it("should not know the positive form of an option which can only be disabled", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--performance"]);

    assert.strictEqual(exitCode, 2);
    assertIncludes(stderr, "Unknown option '--performance'");
    assertNotIncludes(stderr, "Did you mean '--performance'");
    assert.strictEqual(stdout, "");
  });
});
