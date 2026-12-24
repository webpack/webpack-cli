"use strict";

const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { stripVTControlCharacters } = require("node:util");
const webpack = require("webpack");
const { schema: devServerSchema } = require("webpack-dev-server");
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
  it('should show help information using the "--help" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "--help" option with the "verbose" value', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "verbose"], {
      nodeOptions,
    });

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    // Since the output file is very large, let's make sure we have a header and footer.
    expect(
      `${normalizeStdout(stdout.slice(0, 145))}\n...\n${normalizeStdout(stdout.slice(-132))}`,
    ).toMatchSnapshot("stdout");
  });

  it('should show help information using the "--help" option with the "verbose" value #2', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help=verbose"], {
      nodeOptions,
    });

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(
      `${normalizeStdout(stdout.slice(0, 145))}\n...\n${normalizeStdout(stdout.slice(-132))}`,
    ).toMatchSnapshot("stdout");
  });

  it("should show help information using command syntax", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show the same information using the "--help" option and command syntax', async () => {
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

    expect(exitCodeFromOption).toBe(0);
    expect(exitCodeFromCommandSyntax).toBe(0);
    expect(normalizeStderr(stderrFromOption)).toMatchSnapshot("stderr from option");
    expect(normalizeStderr(stderrFromCommandSyntax)).toMatchSnapshot("stderr from command syntax");
    expect(stdoutFromOption).toBe(stdoutFromCommandSyntax);
    expect(normalizeHelp(stdoutFromOption)).toMatchSnapshot("stdout from option");
    expect(normalizeHelp(stdoutFromCommandSyntax)).toMatchSnapshot("stdout from command syntax");
  });

  it('should show help information and respect the "--color" flag using the "--help" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "--color"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(stdout).toContain("\u001B[1m");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information and respect the "--no-color" flag using the "--help" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "--no-color"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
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
    it(`should show help information for '${name}' command using the "--help" option`, async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [name, "--help"], {
        nodeOptions,
      });

      expect(exitCode).toBe(0);
      expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
      expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
    });

    it(`should show help information for '${name}' command using the "--help verbose" option`, async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [name, "--help", "verbose"], {
        nodeOptions,
      });

      expect(exitCode).toBe(0);
      expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
      expect(normalizeHelp(stdout, true)).toMatchSnapshot("stdout");
    });

    it(`should show help information for '${name}' command using command syntax`, async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, ["help", name], {
        nodeOptions,
      });

      expect(exitCode).toBe(0);
      expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
      expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
    });

    it(`should show help information for '${name}' and respect the "--color" flag using the "--help" option`, async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [name, "--help", "--color"], {
        nodeOptions,
      });

      expect(exitCode).toBe(0);
      expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
      expect(stdout).toContain("\u001B[1m");
      expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
    });

    it(`should show help information for '${name}' and respect the "--no-color" flag using the "--help" option`, async () => {
      const { exitCode, stderr, stdout } = await run(__dirname, [name, "--help", "--no-color"], {
        nodeOptions,
      });

      expect(exitCode).toBe(0);
      expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
      expect(stdout).not.toContain("\u001B[1m");
      expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
    });

    const aliases = Array.isArray(alias) ? alias : [alias];

    for (const alias of aliases) {
      it(`should show help information for '${alias}' command using the "--help" option`, async () => {
        const { exitCode, stderr, stdout } = await run(__dirname, [alias, "--help"], {
          nodeOptions,
        });

        expect(exitCode).toBe(0);
        expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
        expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
      });

      it(`should show help information for '${alias}' command using the "--help verbose" option`, async () => {
        const { exitCode, stderr, stdout } = await run(__dirname, [alias, "--help", "verbose"], {
          nodeOptions,
        });

        expect(exitCode).toBe(0);
        expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
        expect(normalizeHelp(stdout, true)).toMatchSnapshot("stdout");
      });

      it(`should show help information for '${alias}' command using command syntax`, async () => {
        const { exitCode, stderr, stdout } = await run(__dirname, ["help", alias], {
          nodeOptions,
        });

        expect(exitCode).toBe(0);
        expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
        expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
      });
    }
  }

  it("should list every option of the installed webpack-dev-server for the 'serve' command", async () => {
    const { exitCode, stdout } = await run(__dirname, ["serve", "--help"], { nodeOptions });

    expect(exitCode).toBe(0);
    expect(getListedFlags(stdout, devServerArguments)).toEqual(
      getExpectedFlags(devServerArguments),
    );
  });

  it("should list every option of the installed webpack for the 'build' command using the \"--help verbose\" option", async () => {
    const { exitCode, stdout } = await run(__dirname, ["build", "--help", "verbose"], {
      nodeOptions,
    });

    expect(exitCode).toBe(0);
    expect(getListedFlags(stdout, webpackArguments)).toEqual(getExpectedFlags(webpackArguments));
  });

  it("should show help information with options for sub commands", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["info", "--help"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information and taking precedence when "--help" and "--version" option using together', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "--version"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help --mode" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--mode"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help --target" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--target"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help --stats" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--stats"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help --cache-type" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--cache-type"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help --cache-type" option when using serve', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "serve", "--cache-type"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help --server-type" option when using serve', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "serve", "--server-type"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help --output-chunk-format" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--output-chunk-format"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help --no-stats" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--no-stats"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help serve --mode" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "serve", "--mode"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help --color" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--color"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(stdout).toContain("\u001B[1m");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help --no-color" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--no-color"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help serve --color" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "serve", "--color"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(stdout).toContain("\u001B[1m");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help serve --no-color" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "serve", "--no-color"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help --version" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--version"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should show help information using the "help -v" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "-v"]);

    expect(exitCode).toBe(0);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should log error for invalid command using the "--help" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "myCommand"]);

    expect(exitCode).toBe(2);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should log error for invalid command using the "--help" option #2', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--flag", "--help"]);

    expect(exitCode).toBe(2);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should log error for invalid command using the "--help" option #3', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["serve", "--flag", "--help"]);

    expect(exitCode).toBe(2);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it("should log error for unknown command using command syntax", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "myCommand"]);

    expect(exitCode).toBe(2);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it("should log error for unknown command using command syntax #2", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "verbose"]);

    expect(exitCode).toBe(2);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it("should log error for unknown option using command syntax #2", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--made"]);

    expect(exitCode).toBe(2);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it("should log error for unknown option using command syntax #3", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "serve", "--made"]);

    expect(exitCode).toBe(2);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it("should log error for unknown option using command syntax #4", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "bui", "--mode"]);

    expect(exitCode).toBe(2);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it("should log error for invalid command using command syntax #3", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "--mode", "serve"]);

    expect(exitCode).toBe(2);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it("should log error for invalid command using command syntax #4", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, [
      "help",
      "serve",
      "--mode",
      "--mode",
    ]);

    expect(exitCode).toBe(2);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should log error for invalid flag with the "--help" option', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "--my-flag"]);

    expect(exitCode).toBe(2);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should log error for invalid flag with the "--help" option #2', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help", "init", "info"]);

    expect(exitCode).toBe(2);
    expect(normalizeStderr(stderr)).toMatchSnapshot("stderr");
    expect(normalizeHelp(stdout)).toMatchSnapshot("stdout");
  });

  it('should log error for invalid flag with the "--help" option #3', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--help="]);

    expect(exitCode).toBe(2);
    expect(stderr).toMatchSnapshot();
    expect(stdout).toBeFalsy();
  });

  it('should log error for invalid flag with the "--help" option #4', async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", "unknown", "--unknown"]);

    expect(exitCode).toBe(2);
    expect(stderr).toMatchSnapshot();
    expect(stdout).toBeFalsy();
  });

  it.each([
    ["--context", "entry-context"],
    ["--watch-options-poll", "watch"],
    ["--bail", "other-options"],
    ["--no-performance", "performance"],
    ["serve --port", "dev-server"],
  ])("should link to the documentation of the '%s' option", async (args, page) => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["help", ...args.split(" ")]);

    expect(exitCode).toBe(0);
    expect(stderr).toBeFalsy();
    expect(stdout).toContain(`Documentation: https://webpack.js.org/configuration/${page}/`);
  });

  it("should not know the positive form of an option which can only be disabled", async () => {
    const { exitCode, stderr, stdout } = await run(__dirname, ["--performance"]);

    expect(exitCode).toBe(2);
    expect(stderr).toContain("Unknown option '--performance'");
    expect(stderr).not.toContain("Did you mean '--performance'");
    expect(stdout).toBeFalsy();
  });
});
