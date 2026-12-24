import { type SpawnOptions } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { type Readable as ReadableType } from "node:stream";
import { fileURLToPath, pathToFileURL } from "node:url";
import util from "node:util";
import { type RootCommand } from "@bomb.sh/tab";
import { type stringifyChunked as stringifyChunkedType } from "@discoveryjs/json-ext";
import {
  type Command as CommanderCommand,
  type CommandOptions as CommanderCommandOptions,
  type Help,
  Option,
  type ParseOptions,
  program,
} from "commander";
import { type Config as EnvinfoConfig, type Options as EnvinfoOptions } from "envinfo";
import { type prepare } from "rechoir";
import {
  type Argument as WebpackArgument,
  type Colors as WebpackColors,
  type Compiler,
  type Configuration,
  type FileCacheOptions,
  type MultiCompiler,
  type MultiConfiguration,
  type MultiStats,
  type Problem,
  type Stats,
  type StatsOptions,
  type WebpackError,
  default as webpack,
} from "webpack";
import { type Configuration as DevServerConfiguration } from "webpack-dev-server";

const WEBPACK_PACKAGE_IS_CUSTOM = Boolean(process.env.WEBPACK_PACKAGE);
const WEBPACK_PACKAGE = WEBPACK_PACKAGE_IS_CUSTOM
  ? (process.env.WEBPACK_PACKAGE as string)
  : "webpack";
const WEBPACK_DEV_SERVER_PACKAGE_IS_CUSTOM = Boolean(process.env.WEBPACK_DEV_SERVER_PACKAGE);
const WEBPACK_DEV_SERVER_PACKAGE = WEBPACK_DEV_SERVER_PACKAGE_IS_CUSTOM
  ? (process.env.WEBPACK_DEV_SERVER_PACKAGE as string)
  : "webpack-dev-server";
const COMPLETION_PACKAGE = "@bomb.sh/tab";

// `webpack-dev-server` v6 is ESM and exposes the server as its `default` export,
// while v5 exports it directly
type DevServerConstructor = typeof import("webpack-dev-server") extends {
  default: infer Server;
}
  ? Server
  : typeof import("webpack-dev-server");

const EXIT_SIGNALS = ["SIGINT", "SIGTERM"];
const DEFAULT_CONFIGURATION_FILES = [
  "webpack.config",
  ".webpack/webpack.config",
  ".webpack/webpackfile",
];

// Non-JavaScript configuration formats that Node.js cannot `import()`.
// webpack-cli reads and parses these itself instead of relying on `interpret`.
// The parsers are intentionally not shipped: the relevant package is imported
// on demand from the user's project, and a helpful error is shown when it is
// missing. `method` is the parser's entry point (`json5`/`toml` expose `parse`,
// `js-yaml` exposes `load`). Hoisted to module scope so it is built only once.
const DATA_FORMAT_LOADERS: Record<string, { package: string; method: "parse" | "load" }> = {
  ".json5": { package: "json5", method: "parse" },
  ".yaml": { package: "js-yaml", method: "load" },
  ".yml": { package: "js-yaml", method: "load" },
  ".toml": { package: "toml", method: "parse" },
};

// TypeScript and JSX configuration files that `tsx` can load through its
// CommonJS require hook (`tsx/cjs`). Used as a fallback when the loaders
// listed in `interpret` are unavailable (for `.mts` there is no `interpret`
// entry at all, so `tsx` is the only fallback).
const TSX_LOADABLE_EXTENSIONS = new Set([".ts", ".tsx", ".cts", ".mts", ".jsx"]);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RecordAny = Record<string, any>;

interface Rechoir {
  prepare: typeof prepare;
}

interface RechoirError extends Error {
  failures: RechoirError[];
  error: Error;
}

type PackageManager = "pnpm" | "yarn" | "npm";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LogHandler = (value: any) => void;

interface Logger {
  error: LogHandler;
  warn: LogHandler;
  info: LogHandler;
  success: LogHandler;
  log: LogHandler;
  raw: LogHandler;
}

interface Colors extends WebpackColors {
  isColorSupported: boolean;
}

type Context = RecordAny;

interface Command extends CommanderCommand {
  pkg?: string;
  forHelp?: boolean;
  context: Context;
}

interface CommandOptions<
  A = void,
  O extends CommanderArgs = CommanderArgs,
  C extends Context = Context,
> extends CommanderCommandOptions {
  rawName: string;
  name: string;
  alias: string | string[];
  description?: string;
  usage?: string;
  dependencies?: string[];
  pkg?: string;
  preload?: () => Promise<C>;
  options?:
    | CommandOption[]
    | ((command: Command & { context: C }) => CommandOption[])
    | ((command: Command & { context: C }) => Promise<CommandOption[]>);
  action: A extends void
    ? (options: O, cmd: Command & { context: C }) => void | Promise<void>
    : (args: A, options: O, cmd: Command & { context: C }) => void | Promise<void>;
}

interface WebpackContext {
  webpack: typeof webpack;
}

interface WebpackDevServerContext {
  devServer: DevServerConstructor;
}

interface KnownWebpackCLICommands {
  build: CommandOptions<string[], CommanderArgs, WebpackContext & Context>;
  serve: CommandOptions<
    string[],
    CommanderArgs,
    WebpackContext & WebpackDevServerContext & Context
  >;
  watch: CommandOptions<string[], CommanderArgs, WebpackContext & Context>;
  version: CommandOptions<void, CommanderArgs, Context>;
  help: CommandOptions<void, CommanderArgs, Context>;
  info: CommandOptions<void, CommanderArgs, Context>;
  configtest: CommandOptions<string | undefined, CommanderArgs, WebpackContext & Context>;
  complete: CommandOptions<void, CommanderArgs, Context>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CommanderArgs = Record<string, any>;

type BasicPrimitive = string | boolean | number;

type EnumValue = string | number | boolean | EnumValueObject | EnumValue[] | null;

interface EnumValueObject {
  [key: string]: EnumValue;
}

interface ArgumentConfig {
  description?: string;
  negatedDescription?: string;
  path?: string;
  multiple?: boolean;
  type: "enum" | "string" | "path" | "number" | "boolean" | "RegExp" | "reset";
  values?: EnumValue[];
}

interface CommandOption {
  name: string;
  alias?: string;
  type?: (
    value: string,
    previous: Record<string, BasicPrimitive | object>,
  ) => Record<string, BasicPrimitive | object>;
  configs?: ArgumentConfig[];
  negative?: boolean;
  multiple?: boolean;
  valueName?: string;
  description?: string;
  describe?: string;
  negatedDescription?: string;
  defaultValue?: string;
  hidden?: boolean;
  negativeHidden?: boolean;
}

interface Env {
  WEBPACK_BUNDLE?: boolean;
  WEBPACK_BUILD?: boolean;
  WEBPACK_WATCH?: boolean;
  WEBPACK_SERVE?: boolean;
}

interface Argv extends RecordAny {
  env: Env;
}

type PotentialPromise<T> = T | Promise<T>;

interface ConfigurationsAndPaths {
  options: Configuration | MultiConfiguration;
  path: WeakMap<object, string[]>;
}

declare interface WebpackCallback {
  (err: null | Error, result?: Stats): void;
  (err: null | Error, result?: MultiStats): void;
}

interface MultiCompilerPlugin {
  apply(compiler: MultiCompiler): void;
}

// Changes the loaded configuration before the compiler is created,
// returns plugins which should be applied to the multi compiler
type ConfigureCompiler = (
  options: Configuration | MultiConfiguration,
) => PotentialPromise<MultiCompilerPlugin[] | void>;

// Runs after the compiler is created, so every plugin has already been applied,
// and before the compilation starts
type PrepareCompiler = (compiler: Compiler | MultiCompiler) => PotentialPromise<void>;

type ProcessedArguments = Parameters<(typeof webpack)["cli"]["processArguments"]>[2];
type Schema = Parameters<(typeof webpack)["cli"]["getArguments"]>[0];

interface KnownOptions {
  config?: string[];
  argv?: Argv;
  env?: Env;
  configNodeEnv?: string;
  watchOptionsStdin?: boolean;
  watch?: boolean;
  failOnWarnings?: boolean;
  isWatchingLikeCommand?: boolean;
  progress?: boolean | "profile";
  analyze?: boolean;
  json?: boolean;
  entry?: string | string[];
  merge?: boolean;
  configName?: string[];
  disableInterpret?: boolean;
  extends?: string[];
  webpack: typeof webpack;
}

type Options =
  // Webpack CLI own options
  KnownOptions &
    // Webpack and webpack-dev-server options
    RecordAny;

const DEFAULT_WEBPACK_PACKAGES: string[] = ["webpack", "loader"];

// Shared visual constants for the help/info/version/configtest "chrome".
// Colors collapse to plain strings when disabled (piped output or `--no-color`),
// so the textual structure stays stable and script-friendly.
const UI_INDENT = "  ";
const UI_DIVIDER_WIDTH = 72;
const UI_STATUS_ICONS = { success: "✔", error: "✖", warning: "⚠", info: "ℹ" } as const;

type StatusKind = keyof typeof UI_STATUS_ICONS;

// Options that get a single-character alias derived from their name.
const FLAGS_WITH_ALIAS = new Set(["devtool", "output-path", "target", "watch", "extends"]);

// Keys the CLI sets on the parsed options itself (never webpack arguments), so
// they don't need to be forwarded to webpack's `processArguments`.
const INTERNAL_OPTION_KEYS = new Set(["webpack", "argv", "isWatchingLikeCommand"]);

// Levenshtein distance via Myers' bit-parallel algorithm, used only for "did you
// mean" suggestions. Inspired by fastest-levenshtein (MIT,
// https://github.com/ka-weihe/fastest-levenshtein).
//
// The 256 KB buffer is allocated lazily on first use: suggestions only run on
// error paths, so a normal build never pays for it.
let levenshteinPeq: Uint32Array | undefined;

function myers32(a: string, b: string, peq: Uint32Array): number {
  const n = a.length;
  const m = b.length;
  const lst = 1 << (n - 1);
  let pv = -1;
  let mv = 0;
  let sc = n;
  let i = n;

  while (i--) {
    peq[a.charCodeAt(i)] |= 1 << i;
  }

  for (i = 0; i < m; i++) {
    let eq = peq[b.charCodeAt(i)];
    const xv = eq | mv;

    eq |= ((eq & pv) + pv) ^ pv;
    mv |= ~(eq | pv);
    pv &= eq;

    if (mv & lst) {
      sc++;
    }

    if (pv & lst) {
      sc--;
    }

    mv = (mv << 1) | 1;
    pv = (pv << 1) | ~(xv | mv);
    mv &= xv;
  }

  i = n;

  while (i--) {
    peq[a.charCodeAt(i)] = 0;
  }

  return sc;
}

function myersX(longer: string, shorter: string, peq: Uint32Array): number {
  const n = shorter.length;
  const m = longer.length;
  const mhc: number[] = [];
  const phc: number[] = [];
  const horizontalSize = Math.ceil(n / 32);
  const verticalSize = Math.ceil(m / 32);

  for (let i = 0; i < horizontalSize; i++) {
    phc[i] = -1;
    mhc[i] = 0;
  }

  let j = 0;

  for (; j < verticalSize - 1; j++) {
    let mv = 0;
    let pv = -1;
    const start = j * 32;
    const verticalLen = Math.min(32, m) + start;

    for (let k = start; k < verticalLen; k++) {
      peq[longer.charCodeAt(k)] |= 1 << k;
    }

    for (let i = 0; i < n; i++) {
      const eq = peq[shorter.charCodeAt(i)];
      const pb = (phc[(i / 32) | 0] >>> i) & 1;
      const mb = (mhc[(i / 32) | 0] >>> i) & 1;
      const xv = eq | mv;
      const xh = ((((eq | mb) & pv) + pv) ^ pv) | eq | mb;
      let ph = mv | ~(xh | pv);
      let mh = pv & xh;

      if ((ph >>> 31) ^ pb) {
        phc[(i / 32) | 0] ^= 1 << i;
      }

      if ((mh >>> 31) ^ mb) {
        mhc[(i / 32) | 0] ^= 1 << i;
      }

      ph = (ph << 1) | pb;
      mh = (mh << 1) | mb;
      pv = mh | ~(xv | ph);
      mv = ph & xv;
    }

    for (let k = start; k < verticalLen; k++) {
      peq[longer.charCodeAt(k)] = 0;
    }
  }

  let mv = 0;
  let pv = -1;
  const start = j * 32;
  const verticalLen = Math.min(32, m - start) + start;

  for (let k = start; k < verticalLen; k++) {
    peq[longer.charCodeAt(k)] |= 1 << k;
  }

  let score = m;

  for (let i = 0; i < n; i++) {
    const eq = peq[shorter.charCodeAt(i)];
    const pb = (phc[(i / 32) | 0] >>> i) & 1;
    const mb = (mhc[(i / 32) | 0] >>> i) & 1;
    const xv = eq | mv;
    const xh = ((((eq | mb) & pv) + pv) ^ pv) | eq | mb;
    let ph = mv | ~(xh | pv);
    let mh = pv & xh;

    score += (ph >>> (m - 1)) & 1;
    score -= (mh >>> (m - 1)) & 1;

    if ((ph >>> 31) ^ pb) {
      phc[(i / 32) | 0] ^= 1 << i;
    }

    if ((mh >>> 31) ^ mb) {
      mhc[(i / 32) | 0] ^= 1 << i;
    }

    ph = (ph << 1) | pb;
    mh = (mh << 1) | mb;
    pv = mh | ~(xv | ph);
    mv = ph & xv;
  }

  for (let k = start; k < verticalLen; k++) {
    peq[longer.charCodeAt(k)] = 0;
  }

  return score;
}

// Levenshtein edit distance between two strings, used for "did you mean"
// suggestions. Exported only so it can be unit-tested directly; the CLI uses it
// through the private `WebpackCLI.#distance`.
export function distance(first: string, second: string): number {
  let a = first;
  let b = second;

  if (a.length < b.length) {
    const tmp = b;

    b = a;
    a = tmp;
  }

  if (b.length === 0) {
    return a.length;
  }

  levenshteinPeq ??= new Uint32Array(0x10000);

  return a.length <= 32 ? myers32(a, b, levenshteinPeq) : myersX(a, b, levenshteinPeq);
}

class ConfigurationLoadingError extends Error {
  name = "ConfigurationLoadingError";

  constructor(errors: [unknown, unknown]) {
    const message =
      `▶ ESM (\`import\`) failed:\n${ConfigurationLoadingError.format(errors[0])}\n\n▶ CJS (\`require\`) failed:\n${ConfigurationLoadingError.format(errors[1])}`.trim();

    super(message);

    this.stack = "";
  }

  // Format a single underlying loading error as verbosely as possible. For
  // module-loading errors (e.g. a `SyntaxError`) `error.stack` begins with a
  // code frame (file, line, source and a caret) that points at the exact
  // location of the problem — far more useful than `error.message` alone. We
  // keep the full stack and surface the Node.js error `code` (e.g.
  // `MODULE_NOT_FOUND`) when present.
  static format(error: unknown): string {
    return ConfigurationLoadingError.indent(ConfigurationLoadingError.describe(error));
  }

  // Build the full, un-indented description of an error, walking the `cause`
  // chain. ES2022 error causes aren't reflected in `error.stack`, so they'd
  // otherwise be lost. A `seen` set guards against cyclic causes.
  static describe(error: unknown, seen = new Set<unknown>()): string {
    if (!(error instanceof Error)) {
      return util.stripVTControlCharacters(String(error));
    }

    seen.add(error);

    let details = (error.stack ?? `${error.name}: ${error.message}`).trimEnd();

    const { code } = error as NodeJS.ErrnoException;

    if (code) {
      details += `\ncode: ${code}`;
    }

    details = util.stripVTControlCharacters(details);

    const { cause } = error;

    if (cause !== null && cause !== undefined && !seen.has(cause)) {
      details += `\n\nCaused by: ${ConfigurationLoadingError.describe(cause, seen)}`;
    }

    return details;
  }

  static indent(text: string): string {
    return text
      .split("\n")
      .map((line) => (line ? `  ${line}` : line))
      .join("\n");
  }
}

class WebpackCLI {
  #colors: Colors | undefined;

  // Created lazily because `#createColors` loads the (large) webpack package,
  // which commands like `version`/`info` don't otherwise need.
  get colors(): Colors {
    return (this.#colors ??= this.#createColors());
  }

  set colors(value: Colors) {
    this.#colors = value;
  }

  logger: Logger;

  #isColorSupportChanged: boolean | undefined;

  // Flag tokens of the current invocation, used to register only the options
  // actually present (instead of all ~850) when setting up a command.
  #argvForParsing: readonly string[] | undefined;

  program: Command;

  constructor() {
    this.logger = this.getLogger();

    // Initialize program
    this.program = program as Command;
    this.program.name("webpack");
    this.program.configureOutput({
      writeErr: (str) => {
        this.logger.error(str);
      },
      outputError: (str, write) => {
        write(`Error: ${this.capitalizeFirstLetter(str.replace(/^error:/, "").trim())}`);
      },
    });
  }

  #createColors(useColor?: boolean): Colors {
    let pkg: typeof webpack | undefined;

    try {
      pkg = require(WEBPACK_PACKAGE);
    } catch {
      // Nothing
    }

    // Some big repos can have a problem with update webpack everywhere, so let's create a simple proxy for colors
    if (!pkg || !pkg.cli || typeof pkg.cli.createColors !== "function") {
      // webpack provides the color helpers; when it isn't available, fall back to
      // identity functions so output is plain (uncolored) text. Returning the
      // string unchanged (rather than an array) is important because the value is
      // passed to consumers — e.g. commander's `formatItem` — that expect a string.
      return new Proxy({} as Colors, {
        get(_target, property) {
          return property === "isColorSupported" ? false : (value: string) => value;
        },
      });
    }

    const { createColors, isColorSupported } = pkg.cli;
    const shouldUseColor = useColor || isColorSupported();

    return { ...createColors({ useColor: shouldUseColor }), isColorSupported: shouldUseColor };
  }

  isPromise<T>(value: Promise<T>): value is Promise<T> {
    return typeof (value as unknown as Promise<T>).then === "function";
  }

  isFunction(value: unknown): value is CallableFunction {
    return typeof value === "function";
  }

  capitalizeFirstLetter(str: string): string {
    return str.length > 0 ? str.charAt(0).toUpperCase() + str.slice(1) : str;
  }

  #commandTerm(command: CommanderCommand): string {
    const aliases = command.aliases().filter(Boolean);

    return aliases.length > 0 ? `${command.name()}|${aliases.join("|")}` : command.name();
  }

  toKebabCase(str: string): string {
    return str.replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
  }

  // Levenshtein edit distance between two strings, for "did you mean" suggestions.
  static #distance(first: string, second: string): number {
    return distance(first, second);
  }

  getLogger(): Logger {
    // Status icons brand every webpack-cli message (`✔`/`✖`/`⚠`/`ℹ`). They sit
    // between the `[webpack-cli]` prefix and the unchanged message text, so
    // tooling that greps the prefix or the message keeps working, and they
    // collapse to plain glyphs when colors are disabled.
    return {
      error: (val) => console.error(`[webpack-cli] ${this.colors.red(`✖ ${util.format(val)}`)}`),
      warn: (val) => console.warn(`[webpack-cli] ${this.colors.yellow(`⚠ ${val}`)}`),
      info: (val) => console.info(`[webpack-cli] ${this.colors.cyan(`ℹ ${val}`)}`),
      success: (val) => console.log(`[webpack-cli] ${this.colors.green(`✔ ${val}`)}`),
      log: (val) => console.log(`[webpack-cli] ${val}`),
      raw: (val) => console.log(val),
    };
  }

  /**
   * Runs a command, the same as `cross-spawn` does.
   * @param {string} command command
   * @param {string[]} args arguments
   * @param {SpawnOptions} options options
   * @returns {Promise<{ status: number | null, error?: Error }>} exit status, or the error when the command fails to start
   */
  async #spawn(
    command: string,
    args: string[],
    options: SpawnOptions = {},
  ): Promise<{ status: number | null; error?: Error }> {
    const { spawn } = await import("node:child_process");
    const run = (command: string, args: string[], options: SpawnOptions) =>
      new Promise<{ status: number | null; error?: Error }>((resolve) => {
        spawn(command, args, options)
          .once("error", (error) => resolve({ status: null, error }))
          .once("close", (status) => resolve({ status }));
      });

    if (process.platform !== "win32") {
      return run(command, args, options);
    }

    // Find the file of the command like `which`, on Windows the current directory goes first
    const extensions = (process.env.PATHEXT || ".EXE;.CMD;.BAT;.COM").split(";");

    if (command.includes(".") && extensions[0] !== "") {
      extensions.unshift("");
    }

    const directories = /[/\\]/.test(command)
      ? [""]
      : [process.cwd(), ...(process.env.PATH || "").split(";")];
    let file: string | undefined;

    search: for (const directory of directories) {
      for (const extension of extensions) {
        const candidate = path.resolve(
          path.join(directory.replace(/^"(.*)"$/, "$1"), command) + extension,
        );

        try {
          if (
            (await fs.promises.stat(candidate)).isFile() &&
            extensions.some(
              (extension) =>
                extension !== "" && candidate.toLowerCase().endsWith(extension.toLowerCase()),
            )
          ) {
            file = candidate;

            break search;
          }
        } catch {
          // Not found
        }
      }
    }

    // Executables run directly
    if (file && /\.(?:com|exe)$/i.test(file)) {
      return run(command, args, options);
    }

    // Other files, e.g. `npm.cmd`, only run in a shell, which doesn't escape arguments, and the
    // `.cmd` shims of packages pass them to another shell, so they are escaped twice
    const isShim = Boolean(file && /node_modules[\\/].bin[\\/][^\\/]+\.cmd$/i.test(file));
    const metaChars = /([()\][%!^"`<>&|;, *?])/g;
    const escapedArgs = args.map((arg) => {
      const quoted = `"${arg
        // Double the backslashes before a quote and escape the quote
        .replaceAll(/(?=(\\+?)?)\1"/g, '$1$1\\"')
        // Double the backslashes at the end, they precede the closing quote
        .replace(/(?=(\\+?)?)\1$/, "$1$1")}"`.replaceAll(metaChars, "^$1");

      return isShim ? quoted.replaceAll(metaChars, "^$1") : quoted;
    });

    return run(
      [path.normalize(command).replaceAll(metaChars, "^$1"), ...escapedArgs].join(" "),
      [],
      { ...options, shell: true },
    );
  }

  async getDefaultPackageManager(): Promise<PackageManager | undefined> {
    try {
      await fs.promises.access(path.resolve(process.cwd(), "package-lock.json"), fs.constants.F_OK);
      return "npm";
    } catch {
      // Nothing
    }

    try {
      await fs.promises.access(path.resolve(process.cwd(), "yarn.lock"), fs.constants.F_OK);
      return "yarn";
    } catch {
      // Nothing
    }

    try {
      await fs.promises.access(path.resolve(process.cwd(), "pnpm-lock.yaml"), fs.constants.F_OK);
      return "pnpm";
    } catch {
      // Nothing
    }

    // A missing package manager fails to start, or exits with an error in the shell on Windows
    for (const packageManager of ["npm", "yarn", "pnpm"] as const) {
      const { error, status } = await this.#spawn(packageManager, ["--version"], {
        stdio: "ignore",
      });

      if (!error && status === 0) {
        return packageManager;
      }
    }

    this.logger.error("No package manager found.");

    process.exit(2);
  }

  async isPackageInstalled(packageName: string): Promise<boolean> {
    if (process.versions.pnp) {
      return true;
    }

    try {
      require.resolve(packageName);
      return true;
    } catch {
      // Nothing
    }

    // Fallback using fs
    let dir = __dirname;

    do {
      try {
        const stats = await fs.promises.stat(path.join(dir, "node_modules", packageName));

        if (stats.isDirectory()) {
          return true;
        }
      } catch {
        // Nothing
      }
    } while (dir !== (dir = path.dirname(dir)));

    // Extra fallback using fs and hidden API
    // @ts-expect-error No types, private API
    const { globalPaths } = await import("node:module");

    // https://github.com/nodejs/node/blob/v18.9.1/lib/internal/modules/cjs/loader.js#L1274
    const results = await Promise.all(
      (globalPaths as string[]).map(async (internalPath) => {
        try {
          const stats = await fs.promises.stat(path.join(internalPath, packageName));

          if (stats.isDirectory()) {
            return true;
          }
        } catch {
          // Nothing
        }

        return false;
      }),
    );

    return results.includes(true);
  }

  async installPackage(
    packageName: string,
    options: { preMessage?: () => void } = {},
  ): Promise<string> {
    const packageManager = await this.getDefaultPackageManager();

    if (!packageManager) {
      this.logger.error("Can't find package manager");

      process.exit(2);
    }

    if (options.preMessage) {
      options.preMessage();
    }

    const { createInterface } = await import("node:readline");

    const prompt = ({
      message,
      defaultResponse,
      stream,
    }: {
      message: string;
      defaultResponse: string;
      stream: NodeJS.WritableStream;
    }) => {
      const rl = createInterface({
        input: process.stdin,
        output: stream,
      });

      return new Promise((resolve) => {
        rl.question(`${message} `, (answer: string) => {
          // Close the stream
          rl.close();

          const response = (answer || defaultResponse).toLowerCase();

          // Resolve with the input response
          if (response === "y" || response === "yes") {
            resolve(true);
          } else {
            resolve(false);
          }
        });
      });
    };

    // yarn uses 'add' command, rest npm and pnpm both use 'install'
    const commandArguments = [packageManager === "yarn" ? "add" : "install", "-D", packageName];
    const commandToBeRun = `${packageManager} ${commandArguments.join(" ")}`;

    let needInstall;

    try {
      needInstall = await prompt({
        message: `[webpack-cli] Would you like to install '${this.colors.green(
          packageName,
        )}' package? (That will run '${this.colors.green(commandToBeRun)}') (${this.colors.yellow(
          "Y/n",
        )})`,
        defaultResponse: "Y",
        stream: process.stderr,
      });
    } catch (error) {
      this.logger.error(error);

      process.exit(error as number);
    }

    if (needInstall) {
      try {
        const { error, status } = await this.#spawn(packageManager, commandArguments, {
          stdio: "inherit",
        });

        if (error) {
          throw error;
        }

        if (status !== 0) {
          throw new Error(`'${commandToBeRun}' exited with code ${status}`);
        }
      } catch (error) {
        this.logger.error(error);

        process.exit(2);
      }

      return packageName;
    }

    process.exit(2);
  }

  async makeCommand<A = void, O extends CommanderArgs = CommanderArgs, C extends Context = Context>(
    options: CommandOptions<A, O, C>,
  ): Promise<Command> {
    const alreadyLoaded = this.program.commands.find(
      (command) => command.name() === options.rawName,
    );

    if (alreadyLoaded) {
      return alreadyLoaded as Command;
    }

    const command = this.program.command(options.name, {
      hidden: options.hidden,
      isDefault: options.isDefault,
    }) as Command & { context: C };

    if (options.description) {
      command.description(options.description);
    }

    if (options.usage) {
      command.usage(options.usage);
    }

    if (Array.isArray(options.alias)) {
      command.aliases(options.alias);
    } else {
      command.alias(options.alias);
    }

    command.pkg = options.pkg || "webpack-cli";

    const { forHelp } = this.program;

    let allDependenciesInstalled = true;

    if (options.dependencies && options.dependencies.length > 0) {
      for (const dependency of options.dependencies) {
        if (
          // Allow to use `./path/to/webpack.js` outside `node_modules`
          (dependency === WEBPACK_PACKAGE && WEBPACK_PACKAGE_IS_CUSTOM) ||
          // Allow to use `./path/to/webpack-dev-server.js` outside `node_modules`
          (dependency === WEBPACK_DEV_SERVER_PACKAGE && WEBPACK_DEV_SERVER_PACKAGE_IS_CUSTOM)
        ) {
          continue;
        }

        const isPkgExist = await this.isPackageInstalled(dependency);

        if (isPkgExist) {
          continue;
        }

        allDependenciesInstalled = false;

        if (forHelp) {
          command.description(
            `${
              options.description
            } To see all available options you need to install ${options.dependencies
              .map((dependency) => `'${dependency}'`)
              .join(", ")}.`,
          );
          continue;
        }

        await this.installPackage(dependency, {
          preMessage: () => {
            this.logger.error(
              `For using '${this.colors.green(
                options.rawName,
              )}' command you need to install: '${this.colors.green(dependency)}' package.`,
            );
          },
        });
      }
    }

    command.context = {} as C;

    if (typeof options.preload === "function") {
      let data;

      try {
        data = await options.preload();
      } catch (err) {
        if (!forHelp) {
          throw err;
        }
      }

      command.context = { ...command.context, ...data };
    }

    if (options.options) {
      // Register every option for help, otherwise only the ones present in argv.
      const neededOptions = forHelp ? undefined : this.#neededOptionNames();

      // With no option flags in argv (e.g. a plain `webpack build`), nothing
      // needs to be registered and no unknown-option suggestions are possible,
      // so skip building the (large) option list entirely. This avoids the
      // schema-to-arguments walk on the most common invocation.
      if (!neededOptions || neededOptions.size > 0) {
        let commandOptions: CommandOption[];

        if (
          forHelp &&
          !allDependenciesInstalled &&
          options.dependencies &&
          options.dependencies.length > 0
        ) {
          commandOptions = [];
        } else if (typeof options.options === "function") {
          commandOptions = await options.options(command);
        } else {
          commandOptions = options.options;
        }

        // Keep all option names (including `no-` negated forms) for "did you mean" suggestions, since not every option is registered below.
        const allOptionNames: string[] = [];

        for (const option of commandOptions) {
          allOptionNames.push(option.name);

          if (this.#optionSupportsNegation(option)) {
            allOptionNames.push(`no-${option.name}`);
          }
        }

        (command as Command & { allOptionNames?: string[] }).allOptionNames = allOptionNames;

        for (const option of commandOptions) {
          if (neededOptions && !this.#isOptionNeeded(option, neededOptions)) {
            continue;
          }

          this.makeOption(command, option);
        }
      }
    }

    command.action(options.action);

    return command;
  }

  #neededOptionNames(): Set<string> | undefined {
    const argv = this.#argvForParsing;

    if (!argv) {
      return undefined;
    }

    const names = new Set<string>();

    for (const token of argv) {
      // Must start with `-` to name an option.
      if (token.length < 2 || token.charCodeAt(0) !== 45) {
        continue;
      }

      if (token.charCodeAt(1) === 45) {
        // Long option: `--name` or `--name=value`.
        let name = token.slice(2);
        const equalsIndex = name.indexOf("=");

        if (equalsIndex !== -1) {
          name = name.slice(0, equalsIndex);
        }

        if (!name) {
          continue;
        }

        names.add(name);

        // `--no-x` must register the `x` option (which provides the negation).
        if (name.startsWith("no-")) {
          names.add(name.slice(3));
        }
      } else {
        // Register every letter of a short token to cover both attached values (`-d<value>`) and combined flags (`-abc`); over-registering is harmless.
        for (const char of token.slice(1).split("=", 1)[0]) {
          names.add(char);
        }
      }
    }

    return names;
  }

  #isOptionNeeded(option: CommandOption, neededOptions: Set<string>): boolean {
    if (neededOptions.has(option.name)) {
      return true;
    }

    // `makeOption` derives a single-character alias for these from the name.
    const alias = option.alias ?? (FLAGS_WITH_ALIAS.has(option.name) ? option.name[0] : undefined);

    return typeof alias === "string" && neededOptions.has(alias);
  }

  // Mirrors when `makeOption` registers a `--no-<name>` negated option.
  #optionSupportsNegation(option: CommandOption): boolean {
    if (option.configs) {
      return option.configs.some(
        (config) =>
          config.type === "boolean" ||
          (config.type === "enum" && (config.values || []).includes(false)),
      );
    }

    return Boolean(option.negative);
  }

  makeOption(command: Command, option: CommandOption) {
    type MainOption = Pick<
      CommandOption,
      "valueName" | "description" | "defaultValue" | "multiple" | "configs"
    > & {
      flags: string;
      type: Set<BooleanConstructor | StringConstructor | NumberConstructor>;
    };
    type NegativeOption = Pick<
      CommandOption,
      "valueName" | "description" | "defaultValue" | "multiple"
    > & {
      flags: string;
    };
    let mainOption: MainOption;
    let negativeOption: NegativeOption | undefined;

    if (FLAGS_WITH_ALIAS.has(option.name)) {
      [option.alias] = option.name;
    }

    if (option.configs) {
      let needNegativeOption = false;
      let negatedDescription;
      const mainOptionType: MainOption["type"] = new Set();

      for (const config of option.configs) {
        switch (config.type) {
          case "reset":
            mainOptionType.add(Boolean);
            break;
          case "boolean":
            if (!needNegativeOption) {
              needNegativeOption = true;
              negatedDescription = config.negatedDescription;
            }

            mainOptionType.add(Boolean);
            break;
          case "number":
            mainOptionType.add(Number);
            break;
          case "string":
          case "path":
          case "RegExp":
            mainOptionType.add(String);
            break;
          case "enum": {
            let hasFalseEnum = false;

            for (const value of config.values || []) {
              switch (typeof value) {
                case "string":
                  mainOptionType.add(String);
                  break;
                case "number":
                  mainOptionType.add(Number);
                  break;
                case "boolean":
                  if (!hasFalseEnum && value === false) {
                    hasFalseEnum = true;
                    break;
                  }

                  mainOptionType.add(Boolean);
                  break;
              }
            }

            if (!needNegativeOption) {
              needNegativeOption = hasFalseEnum;
              negatedDescription = config.negatedDescription;
            }
          }
        }
      }

      mainOption = {
        flags: option.alias ? `-${option.alias}, --${option.name}` : `--${option.name}`,
        valueName: option.valueName || "value",
        description: option.description || "",
        type: mainOptionType,
        multiple: option.multiple,
        defaultValue: option.defaultValue,
        configs: option.configs,
      };

      if (needNegativeOption) {
        negativeOption = {
          flags: `--no-${option.name}`,
          description:
            negatedDescription || option.negatedDescription || `Negative '${option.name}' option.`,
        };
      }
    } else {
      mainOption = {
        flags: option.alias ? `-${option.alias}, --${option.name}` : `--${option.name}`,
        valueName: option.valueName || "value",
        description: option.description || "",
        type: option.type
          ? new Set(Array.isArray(option.type) ? option.type : [option.type])
          : new Set([Boolean]),
        multiple: option.multiple,
        defaultValue: option.defaultValue,
      };

      if (option.negative) {
        negativeOption = {
          flags: `--no-${option.name}`,
          description: option.negatedDescription || `Negative '${option.name}' option.`,
        };
      }
    }

    if (mainOption.type.size > 1 && mainOption.type.has(Boolean)) {
      mainOption.flags = `${mainOption.flags} [${mainOption.valueName}${
        mainOption.multiple ? "..." : ""
      }]`;
    } else if (mainOption.type.size > 0 && !mainOption.type.has(Boolean)) {
      mainOption.flags = `${mainOption.flags} <${mainOption.valueName}${
        mainOption.multiple ? "..." : ""
      }>`;
    }

    if (mainOption.type.size === 1) {
      if (mainOption.type.has(Number)) {
        let skipDefault = true;

        const optionForCommand = new Option(mainOption.flags, mainOption.description)
          .argParser((value: string, prev: number | number[] = []) => {
            if (mainOption.defaultValue && mainOption.multiple && skipDefault) {
              prev = [];
              skipDefault = false;
            }

            return mainOption.multiple ? [...(prev as number[]), Number(value)] : Number(value);
          })
          .default(mainOption.defaultValue);

        optionForCommand.hidden = option.hidden || false;

        command.addOption(optionForCommand);
      } else if (mainOption.type.has(String)) {
        let skipDefault = true;

        const optionForCommand = new Option(mainOption.flags, mainOption.description)
          .argParser((value: string, prev: string | string[] = []) => {
            if (mainOption.defaultValue && mainOption.multiple && skipDefault) {
              prev = [];
              skipDefault = false;
            }

            return mainOption.multiple ? [...(prev as string[]), value] : value;
          })
          .default(mainOption.defaultValue);

        optionForCommand.hidden = option.hidden || false;

        if (option.configs) {
          (optionForCommand as Option & { configs: ArgumentConfig[] }).configs = option.configs;
        }

        command.addOption(optionForCommand);
      } else if (mainOption.type.has(Boolean)) {
        const optionForCommand = new Option(mainOption.flags, mainOption.description).default(
          mainOption.defaultValue,
        );

        optionForCommand.hidden = option.hidden || false;

        command.addOption(optionForCommand);
      } else {
        const optionForCommand = new Option(mainOption.flags, mainOption.description)
          .argParser([...mainOption.type][0] as (value: string, previous: unknown) => unknown)
          .default(mainOption.defaultValue);

        optionForCommand.hidden = option.hidden || false;

        command.addOption(optionForCommand);
      }
    } else if (mainOption.type.size > 1) {
      let skipDefault = true;

      const optionForCommand = new Option(mainOption.flags, mainOption.description)
        .argParser((value: string, prev: number | string | number[] | string[] = []) => {
          if (mainOption.defaultValue && mainOption.multiple && skipDefault) {
            prev = [];
            skipDefault = false;
          }

          if (mainOption.type.has(Number)) {
            const numberValue = Number(value);

            if (!Number.isNaN(numberValue)) {
              return mainOption.multiple ? [...(prev as number[]), numberValue] : numberValue;
            }
          }

          if (mainOption.type.has(String)) {
            return mainOption.multiple ? [...(prev as string[]), value] : value;
          }

          return value;
        })
        .default(mainOption.defaultValue);

      optionForCommand.hidden = option.hidden || false;

      if (option.configs) {
        (optionForCommand as Option & { configs: ArgumentConfig[] }).configs = option.configs;
      }

      command.addOption(optionForCommand);
    } else if (mainOption.type.size === 0 && negativeOption) {
      const optionForCommand = new Option(mainOption.flags, mainOption.description);

      // Hide stub option
      // TODO find a solution to hide such options in the new commander version, for example `--performance` and `--no-performance` because we don't have `--performance` at all
      optionForCommand.hidden = option.hidden || true;
      (optionForCommand as Option & { internal?: boolean }).internal = true;

      command.addOption(optionForCommand);
    }

    if (negativeOption) {
      const optionForCommand = new Option(negativeOption.flags, negativeOption.description).default(
        false,
      );

      optionForCommand.hidden = option.hidden || option.negativeHidden || false;

      command.addOption(optionForCommand);
    }
  }

  isMultipleConfiguration(
    config: Configuration | MultiConfiguration,
  ): config is MultiConfiguration {
    return Array.isArray(config);
  }

  isMultipleCompiler(compiler: Compiler | MultiCompiler): compiler is MultiCompiler {
    return (compiler as MultiCompiler).compilers as unknown as boolean;
  }

  isValidationError(error: unknown): error is WebpackError {
    return (error as Error).name === "ValidationError";
  }

  // Cache the expensive schema-to-arguments walk per webpack module and schema, held via `WeakRef` so the GC can reclaim the ~1MB result after command setup (a miss simply rebuilds it).
  #argumentsCache = new WeakMap<
    object,
    Map<Schema, WeakRef<ReturnType<(typeof webpack)["cli"]["getArguments"]>>>
  >();

  #getArguments(webpackMod: typeof webpack, schema: Schema) {
    let perModuleCache = this.#argumentsCache.get(webpackMod);

    if (!perModuleCache) {
      perModuleCache = new Map();
      this.#argumentsCache.set(webpackMod, perModuleCache);
    }

    let args = perModuleCache.get(schema)?.deref();

    if (!args) {
      args = webpackMod.cli.getArguments(schema);
      perModuleCache.set(schema, new WeakRef(args));
    }

    return args;
  }

  schemaToOptions(
    webpackMod: typeof webpack,
    schema: Schema = undefined,
    additionalOptions: CommandOption[] = [],
    override: Partial<CommandOption> = {},
  ): CommandOption[] {
    const args = this.#getArguments(webpackMod, schema);
    // Take memory
    const options: CommandOption[] = Array.from({
      length: additionalOptions.length + Object.keys(args).length,
    });

    let i = 0;
    // Adding own options
    for (; i < additionalOptions.length; i++) options[i] = additionalOptions[i];

    // Adding core options
    for (const name in args) {
      const meta = args[name];
      options[i++] = {
        ...meta,
        name,
        description: meta.description,
        hidden: !this.#minimumHelpOptions.has(name),
        negativeHidden: !this.#minimumNegativeHelpOptions.has(name),
        ...override,
      };
    }

    return options;
  }

  #processArguments(
    webpackMod: typeof webpack,
    args: Record<string, WebpackArgument>,
    configuration: RecordAny,
    values: ProcessedArguments,
  ) {
    const problems = webpackMod.cli.processArguments(args, configuration, values);

    if (problems) {
      type StringsKeys<T> = { [K in keyof T]: T[K] extends string ? K : never }[keyof T];

      const groupBy = <K extends keyof Problem & StringsKeys<Problem>>(xs: Problem[], key: K) =>
        xs.reduce(
          (rv, problem) => {
            const path = problem[key];

            (rv[path] ||= []).push(problem);

            return rv;
          },
          {} as Record<string, Problem[]>,
        );
      const problemsByPath = groupBy<"path">(problems, "path");

      for (const path in problemsByPath) {
        const problems = problemsByPath[path];

        for (const problem of problems) {
          this.logger.error(
            `${this.capitalizeFirstLetter(problem.type.replaceAll("-", " "))}${
              problem.value ? ` '${problem.value}'` : ""
            } for the '--${problem.argument.replaceAll(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}' option${
              problem.index ? ` by index '${problem.index}'` : ""
            }`,
          );

          if (problem.expected) {
            if (problem.expected === "true | false") {
              this.logger.error("Expected: without value or negative option");
            } else {
              this.logger.error(`Expected: '${problem.expected}'`);
            }
          }
        }
      }

      process.exit(2);
    }
  }

  async #outputHelp(
    options: string[],
    isVerbose: boolean,
    isHelpCommandSyntax: boolean,
    program: Command,
  ) {
    const isOption = (value: string): boolean => value.startsWith("-");
    const isGlobalOption = (value: string) =>
      value === "--color" ||
      value === "--no-color" ||
      value === "-v" ||
      value === "--version" ||
      value === "-h" ||
      value === "--help";
    const { bold } = this.colors;
    // Shared "chrome" used to render the help screens. These are purely visual:
    // colors collapse to plain strings when colors are disabled (e.g. piped output
    // or `--no-color`), so the textual structure stays stable for scripts.
    const INDENT = UI_INDENT;
    const divider = this.#uiDivider();
    const header = (title: string) => this.#uiHeader(title);
    // Section headings ("Options", "Commands", …) get a colored title and an underline.
    const sectionTitle = (title: string) => this.#uiSectionTitle(title);
    const outputIncorrectUsageOfHelp = () => {
      this.logger.error("Incorrect use of help");
      this.logger.error(
        "Please use: 'webpack help [command] [option]' | 'webpack [command] --help'",
      );
      this.logger.error("Run 'webpack --help' to see available commands and options");
      process.exit(2);
    };

    const isGlobalHelp = options.length === 0;
    const isCommandHelp = options.length === 1 && !isOption(options[0]);

    if (isGlobalHelp || isCommandHelp) {
      program.configureHelp({
        helpWidth:
          typeof process.env.WEBPACK_CLI_HELP_WIDTH !== "undefined"
            ? Number.parseInt(process.env.WEBPACK_CLI_HELP_WIDTH, 10)
            : 40,
        sortSubcommands: true,
        // Support multiple aliases
        commandUsage: (command) => {
          let parentCmdNames = "";

          for (let parentCmd = command.parent; parentCmd; parentCmd = parentCmd.parent) {
            parentCmdNames = `${parentCmd.name()} ${parentCmdNames}`;
          }

          if (isGlobalHelp) {
            // Show both supported invocation syntaxes on a single line.
            return `${parentCmdNames}${command.usage()} | ${parentCmdNames}[command] [options]`;
          }

          return `${parentCmdNames}${this.#commandTerm(command)} ${command.usage()}`;
        },
        // Support multiple aliases
        subcommandTerm: (command) => {
          const usage = command.usage();
          return `${this.#commandTerm(command)}${usage.length > 0 ? ` ${usage}` : ""}`;
        },
        visibleOptions: function visibleOptions(command) {
          return command.options.filter((option) => {
            if ((option as Option & { internal?: boolean }).internal) {
              return false;
            }

            // Hide `--watch` option when developer use `webpack watch --help`
            if (
              (options[0] === "w" || options[0] === "watch") &&
              (option.name() === "watch" || option.name() === "no-watch")
            ) {
              return false;
            }

            if (option.hidden) {
              return isVerbose;
            }

            return true;
          });
        },
        padWidth(command, helper: Help) {
          return Math.max(
            helper.longestArgumentTermLength(command, helper),
            helper.longestOptionTermLength(command, helper),
            // For global options
            helper.longestOptionTermLength(program, helper),
            helper.longestSubcommandTermLength(isGlobalHelp ? program : command, helper),
          );
        },
        formatHelp: (command, helper: Help) => {
          // `helper.formatItem` is ANSI-aware (it pads using the visible width), so we
          // can colorize the term and keep every description column aligned.
          const formatItem = (term: string, description: string) => {
            if (description) {
              return helper.formatItem(
                bold(term),
                helper.padWidth(command, helper),
                description,
                helper,
              );
            }

            return `${INDENT}${bold(term)}`;
          };

          const formatList = (textArray: string[]) => textArray.join("\n");

          const addSection = (output: string[], title: string, items: string[]) =>
            items.length > 0 ? [...output, sectionTitle(title), formatList(items), ""] : output;

          // Header — a branded, divided title for the screen.
          let output = [
            "",
            header(isGlobalHelp ? "webpack" : `webpack ${command.name()}`),
            divider,
          ];

          // Description
          const commandDescription = isGlobalHelp
            ? "The build tool for modern web applications."
            : helper.commandDescription(command);

          if (commandDescription.length > 0) {
            output = [...output, commandDescription, ""];
          }

          // Usage
          output = [...output, `${bold("Usage:")} ${helper.commandUsage(command)}`, ""];

          // Arguments
          output = addSection(
            output,
            "Arguments",
            helper
              .visibleArguments(command)
              .map((argument) => formatItem(argument.name(), argument.description)),
          );

          // Options
          output = addSection(
            output,
            "Options",
            helper
              .visibleOptions(command)
              .map((option) =>
                formatItem(helper.optionTerm(option), helper.optionDescription(option)),
              ),
          );

          // Global options
          output = addSection(
            output,
            "Global options",
            program.options.map((option) =>
              formatItem(helper.optionTerm(option), helper.optionDescription(option)),
            ),
          );

          // Commands
          output = addSection(
            output,
            "Commands",
            helper
              .visibleCommands(isGlobalHelp ? program : command)
              .map((subcommand) =>
                formatItem(
                  helper.subcommandTerm(subcommand),
                  helper.subcommandDescription(subcommand),
                ),
              ),
          );

          return [...output, divider].join("\n");
        },
      });

      if (isGlobalHelp) {
        await Promise.all(
          Object.values(this.#commands).map((knownCommand) =>
            this.#loadCommandByName(knownCommand.rawName),
          ),
        );

        const buildCommand = this.#findCommandByName(this.#commands.build.rawName);

        if (buildCommand) {
          this.logger.raw(buildCommand.helpInformation());
        }
      } else {
        const [name] = options;

        const command = await this.#loadCommandByName(name);

        if (!command) {
          this.logger.error(`Can't find and load command '${name}'`);
          this.logger.error("Run 'webpack --help' to see available commands and options.");
          process.exit(2);
        }

        this.logger.raw(command.helpInformation());
      }
    } else if (isHelpCommandSyntax) {
      let isCommandSpecified = false;
      let commandName = this.#commands.build.rawName;
      let optionName = "";

      if (options.length === 1) {
        [optionName] = options;
      } else if (options.length === 2) {
        isCommandSpecified = true;
        [commandName, optionName] = options;

        if (isOption(commandName)) {
          outputIncorrectUsageOfHelp();
        }
      } else {
        outputIncorrectUsageOfHelp();
      }

      const command = isGlobalOption(optionName)
        ? program
        : await this.#loadCommandByName(commandName);

      if (!command) {
        this.logger.error(`Can't find and load command '${commandName}'`);
        this.logger.error("Run 'webpack --help' to see available commands and options");
        process.exit(2);
      }

      const option = command.options.find(
        (option) => option.short === optionName || option.long === optionName,
      );

      if (!option) {
        this.logger.error(`Unknown option '${optionName}'`);
        this.logger.error("Run 'webpack --help' to see available commands and options");
        process.exit(2);
        return;
      }

      const nameOutput =
        option.flags.replace(/^.+[[<]/, "").replace(/(\.\.\.)?[\]>].*$/, "") +
        (option.variadic === true ? "..." : "");
      const value = option.required ? `<${nameOutput}>` : option.optional ? `[${nameOutput}]` : "";
      const scope = isCommandSpecified ? ` ${commandName}` : "";

      this.logger.raw("");
      this.logger.raw(header(option.long ?? optionName));
      this.logger.raw(divider);
      this.logger.raw(
        `${INDENT}${bold("Usage:")} webpack${scope} ${option.long}${value ? ` ${value}` : ""}`,
      );

      if (option.short) {
        this.logger.raw(
          `${INDENT}${bold("Short:")} webpack${scope} ${option.short}${value ? ` ${value}` : ""}`,
        );
      }

      if (option.description) {
        this.logger.raw(`${INDENT}${bold("Description:")} ${option.description}`);
      }

      const { configs } = option as Option & { configs?: ArgumentConfig[] };

      if (configs) {
        const possibleValues = configs.reduce((accumulator, currentValue) => {
          if (currentValue.values) {
            return [...accumulator, ...currentValue.values];
          }

          return accumulator;
        }, [] as EnumValue[]);

        if (possibleValues.length > 0) {
          // Convert the possible values to a union type string
          // ['mode', 'development', 'production'] => "'mode' | 'development' | 'production'"
          // [false, 'eval'] => "false | 'eval'"
          const possibleValuesUnionTypeString = possibleValues
            .map((value) => (typeof value === "string" ? `'${value}'` : value))
            .join(" | ");

          this.logger.raw(`${INDENT}${bold("Possible values:")} ${possibleValuesUnionTypeString}`);
        }
      }

      this.logger.raw(divider);
      this.logger.raw("");

      // TODO implement this after refactor cli arguments
      // logger.raw('Documentation: https://webpack.js.org/option/name/');
    } else {
      outputIncorrectUsageOfHelp();
    }

    // Footer — shared across every help screen and framed command.
    this.logger.raw(this.#uiFooter({ verbose: isVerbose }));
    process.exit(0);
  }

  async #renderVersion(options: { output?: string } = {}): Promise<string> {
    const info = await this.#getInfoOutput({
      ...options,
      information: {
        npmPackages: `{${DEFAULT_WEBPACK_PACKAGES.map((item) => `*${item}*`).join(",")}}`,
      },
    });

    // `--output json|markdown` must stay machine-readable, so only the default
    // plain-text output gets the visual treatment.
    return typeof options.output === "undefined" ? this.#renderEnvinfo(info) : info;
  }

  // ─── Shared UI "chrome" ──────────────────────────────────────────────────
  // Small, pure(-ish) renderers for the CLI's visual structure. They read
  // `this.colors`, which collapses to plain strings when colors are disabled,
  // so the textual layout is identical with or without ANSI.

  /** A horizontal rule used to separate sections. */
  #uiDivider(): string {
    // Separators should recede behind content, so render them faint rather than
    // in a saturated color (default-blue is the least readable hue on dark terminals).
    return this.colors.dim("─".repeat(UI_DIVIDER_WIDTH));
  }

  /** A branded title, e.g. `⬡ webpack build`. */
  #uiHeader(title: string): string {
    const { bold, cyan } = this.colors;
    return `${bold(cyan("⬡"))} ${bold(cyan(title))}`;
  }

  /** A section heading with an underline, e.g. `Options` followed by a divider. */
  #uiSectionTitle(title: string): string {
    const { bold, cyan } = this.colors;
    return `${bold(cyan(title))}\n${this.#uiDivider()}`;
  }

  /** A single status message prefixed with an icon (`✔`/`✖`/`⚠`/`ℹ`). */
  #uiStatusLine(kind: StatusKind, message: string): string {
    const { green, red, yellow, cyan } = this.colors;
    const color = { success: green, error: red, warning: yellow, info: cyan }[kind];
    return `${color(UI_STATUS_ICONS[kind])} ${message}`;
  }

  /** The header block printed at the top of a framed command (`info`, `version`, …). */
  #uiCommandHeader(name: string, description?: string): string {
    const lines = ["", this.#uiHeader(`webpack ${name}`), this.#uiDivider()];

    if (description) {
      lines.push(description, "");
    }

    return lines.join("\n");
  }

  /** The documentation footer shared by every help and framed-command screen. */
  #uiFooter(options: { verbose?: boolean } = {}): string {
    const { bold, cyan, red } = this.colors;
    const lines: string[] = [];

    if (!options.verbose) {
      lines.push(
        `${cyan("ℹ")} Run ${bold("'webpack --help=verbose'")} to see all available commands and options.`,
      );
    }

    lines.push(
      "",
      `${bold("Webpack documentation:")}  ${cyan("https://webpack.js.org/")}`,
      `${bold("CLI documentation:")}      ${cyan("https://webpack.js.org/api/cli/")}`,
      `${bold("Made with")} ${red("♥")} ${bold("by the webpack team")}`,
    );

    return lines.join("\n");
  }

  /**
   * Renders the plain-text output of `envinfo` (used by `info` and `version`)
   * into branded sections with aligned rows. Section titles keep their trailing
   * colon so existing tooling/assertions that grep for e.g. "System:" keep
   * working, and "requested => resolved" version pairs are shown with a "→"
   * arrow.
   * @param {string} raw The raw multi-line text produced by `envinfo`.
   * @returns {string} The styled, section-divided output.
   */
  #renderEnvinfo(raw: string): string {
    const { bold, cyan, green } = this.colors;
    const lines: string[] = [];
    const sections: { title: string; rows: { label: string; value: string }[] }[] = [];
    let section: (typeof sections)[number] | undefined;

    for (const line of raw.split("\n")) {
      const sectionMatch = /^ {2}(\S[^:]*):\s*$/.exec(line);

      if (sectionMatch) {
        section = { title: sectionMatch[1].trim(), rows: [] };
        sections.push(section);
        continue;
      }

      const rowMatch = /^ {4}([^:]+):\s*(.*)$/.exec(line);

      if (rowMatch && section) {
        section.rows.push({ label: rowMatch[1].trim(), value: rowMatch[2].trim() || "N/A" });
      }
    }

    for (const { title, rows } of sections) {
      if (rows.length === 0) {
        continue;
      }

      const labelWidth = Math.max(...rows.map((row) => row.label.length)) + 1;

      lines.push("", this.#uiHeader(`${title}:`), this.#uiDivider());

      for (const { label, value } of rows) {
        const arrowIndex = value.indexOf("=>");
        const renderedValue =
          arrowIndex === -1
            ? green(value)
            : `${green(value.slice(0, arrowIndex).trim())} ${cyan("→")} ${bold(green(value.slice(arrowIndex + 2).trim()))}`;

        lines.push(`${UI_INDENT}${bold(`${label}:`.padEnd(labelWidth))}  ${renderedValue}`);
      }
    }

    return [...lines, this.#uiDivider()].join("\n");
  }

  /**
   * Prints a framed command screen: a branded header, the command body, and the
   * shared documentation footer. Used by `info`, `version` and `configtest`.
   * @param {object} meta The command name and a one-line description.
   * @param {Function} body A callback that prints the command's main output.
   */
  async #frame(
    meta: { name: string; description: string },
    body: () => void | Promise<void>,
  ): Promise<void> {
    this.logger.raw(this.#uiCommandHeader(meta.name, meta.description));
    await body();
    this.logger.raw(this.#uiFooter());
  }

  /** Prints a status message with an icon; errors go to stderr, the rest to stdout. */
  #status(kind: StatusKind, message: string): void {
    if (kind === "error") {
      process.stderr.write(`${this.#uiStatusLine(kind, message)}\n`);
      return;
    }

    this.logger.raw(this.#uiStatusLine(kind, message));
  }

  async #getInfoOutput(options: {
    output?: string;
    additionalPackage?: string[];
    information?: EnvinfoConfig;
  }): Promise<string> {
    let { output } = options;
    const envinfoConfig: EnvinfoOptions = {};

    if (output) {
      // Remove quotes if exist
      output = output.replaceAll(/['"]+/g, "");

      switch (output) {
        case "markdown":
          envinfoConfig.markdown = true;
          break;
        case "json":
          envinfoConfig.json = true;
          break;
        default:
          this.logger.error(`'${output}' is not a valid value for output`);
          process.exit(2);
      }
    }

    let envinfoOptions: EnvinfoConfig;

    if (options.information) {
      envinfoOptions = options.information;
    } else {
      const defaultInformation: EnvinfoConfig = {
        Binaries: ["Node", "Yarn", "npm", "pnpm"],
        Browsers: [
          "Brave Browser",
          "Chrome",
          "Chrome Canary",
          "Edge",
          "Firefox",
          "Firefox Developer Edition",
          "Firefox Nightly",
          "Internet Explorer",
          "Safari",
          "Safari Technology Preview",
        ],
        // @ts-expect-error No in types
        Monorepos: ["Yarn Workspaces", "Lerna"],
        System: ["OS", "CPU", "Memory"],
        npmGlobalPackages: ["webpack", "webpack-cli", "webpack-dev-server"],
      };

      const npmPackages = [...DEFAULT_WEBPACK_PACKAGES, ...(options.additionalPackage || [])];

      defaultInformation.npmPackages = `{${npmPackages.map((item) => `*${item}*`).join(",")}}`;

      envinfoOptions = defaultInformation;
    }

    const envinfo = (await import("envinfo")).default;

    let info = await envinfo.run(envinfoOptions, envinfoConfig);

    info = info.replace("npmPackages", "Packages");
    info = info.replace("npmGlobalPackages", "Global Packages");

    return info;
  }

  async #loadPackage<T>(pkg: string, isCustom: boolean): Promise<T> {
    const importTarget =
      isCustom && /^(?:[A-Za-z]:(\\|\/)|\\\\|\/)/.test(pkg) ? pathToFileURL(pkg).toString() : pkg;

    return (await import(importTarget)).default;
  }

  async loadWebpack(): Promise<typeof webpack> {
    return this.#loadPackage(WEBPACK_PACKAGE, WEBPACK_PACKAGE_IS_CUSTOM);
  }

  async loadWebpackDevServer(): Promise<DevServerConstructor> {
    return this.#loadPackage(WEBPACK_DEV_SERVER_PACKAGE, WEBPACK_DEV_SERVER_PACKAGE_IS_CUSTOM);
  }

  #minimumHelpOptions = new Set([
    "mode",
    "watch",
    "watch-options-stdin",
    "stats",
    "devtool",
    "entry",
    "target",
    "name",
    "output-path",
    "extends",
  ]);

  #minimumNegativeHelpOptions = new Set(["devtool"]);

  #CLIOptions: CommandOption[] = [
    // For configs
    {
      name: "config",
      alias: "c",
      configs: [
        {
          type: "string",
        },
      ],
      multiple: true,
      valueName: "pathToConfigFile",
      description:
        'Provide path to one or more webpack configuration files to process, e.g. "./webpack.config.js".',
      hidden: false,
    },
    {
      name: "config-name",
      configs: [
        {
          type: "string",
        },
      ],
      multiple: true,
      valueName: "name",
      description:
        "Name(s) of particular configuration(s) to use if configuration file exports an array of multiple configurations.",
      hidden: false,
    },
    {
      name: "merge",
      alias: "m",
      configs: [
        {
          type: "enum",
          values: [true],
        },
      ],
      description: "Merge two or more configurations using 'webpack-merge'.",
      hidden: false,
    },
    // Complex configs
    {
      name: "env",
      type: (
        value: string,
        previous: Record<string, BasicPrimitive | object> = {},
      ): Record<string, BasicPrimitive | object> => {
        // This ensures we're only splitting by the first `=`
        const [allKeys, val] = value.split(/[=](.+)/, 2);
        const splitKeys = allKeys.split(/\.(?!$)/);

        let prevRef = previous;

        for (let [index, someKey] of splitKeys.entries()) {
          // https://github.com/webpack/webpack-cli/issues/3284
          if (someKey.endsWith("=")) {
            // remove '=' from key
            someKey = someKey.slice(0, -1);
            // @ts-expect-error we explicitly want to set it to undefined
            prevRef[someKey] = undefined;
            continue;
          }

          if (!prevRef[someKey]) {
            prevRef[someKey] = {};
          }

          if (typeof prevRef[someKey] === "string") {
            prevRef[someKey] = {};
          }

          if (index === splitKeys.length - 1) {
            prevRef[someKey] = typeof val === "string" ? val : true;
          }

          prevRef = prevRef[someKey] as Record<string, string | object | boolean>;
        }

        return previous;
      },
      multiple: true,
      description:
        'Environment variables passed to the configuration when it is a function, e.g. "myvar" or "myvar=myval".',
      hidden: false,
    },
    {
      name: "config-node-env",
      configs: [
        {
          type: "string",
        },
      ],
      multiple: false,
      description:
        "Sets process.env.NODE_ENV to the specified value for access within the configuration.",
      hidden: false,
    },

    // Adding more plugins
    {
      name: "analyze",
      configs: [
        {
          type: "enum",
          values: [true],
        },
      ],
      multiple: false,
      description: "It invokes webpack-bundle-analyzer plugin to get bundle information.",
      hidden: false,
    },
    {
      name: "progress",
      configs: [
        {
          type: "string",
        },
        {
          type: "enum",
          values: [true],
        },
      ],
      description: "Print compilation progress during build.",
      hidden: false,
    },

    // Output options
    {
      name: "json",
      configs: [
        {
          type: "string",
        },
        {
          type: "enum",
          values: [true],
        },
      ],
      alias: "j",
      valueName: "pathToJsonFile",
      description: "Prints result as JSON or store it in a file.",
      hidden: false,
    },
    {
      name: "fail-on-warnings",
      configs: [
        {
          type: "enum",
          values: [true],
        },
      ],
      description: "Stop webpack-cli process with non-zero exit code on warnings from webpack.",
      hidden: false,
    },
    {
      name: "disable-interpret",
      configs: [
        {
          type: "enum",
          values: [true],
        },
      ],
      description: "Disable interpret for loading the config file.",
      hidden: false,
    },
  ];

  #commands: KnownWebpackCLICommands = {
    build: {
      rawName: "build",
      name: "build [entries...]",
      alias: ["bundle", "b"],
      description: "Run webpack (default command, can be omitted).",
      usage: "[entries...] [options]",
      dependencies: [WEBPACK_PACKAGE],
      preload: async () => {
        const webpack = await this.loadWebpack();
        return { webpack };
      },
      options: async (cmd) =>
        this.schemaToOptions(cmd.context.webpack, undefined, this.#CLIOptions),
      action: async (entries, options, cmd) => {
        const { webpack } = cmd.context;

        if (entries.length > 0) {
          options.entry = [...entries, ...(options.entry || [])];
        }

        options.webpack = webpack;

        await this.runWebpack(options as Options, false);
      },
    },
    watch: {
      rawName: "watch",
      name: "watch [entries...]",
      alias: "w",
      description: "Run webpack and watch for files changes.",
      usage: "[entries...] [options]",
      dependencies: [WEBPACK_PACKAGE],
      preload: async () => {
        const webpack = await this.loadWebpack();
        return { webpack };
      },
      options: async (cmd) =>
        this.schemaToOptions(cmd.context.webpack, undefined, this.#CLIOptions),
      action: async (entries, options, cmd) => {
        const { webpack } = cmd.context;

        if (entries.length > 0) {
          options.entry = [...entries, ...(options.entry || [])];
        }

        options.webpack = webpack;

        await this.runWebpack(options as Options, true);
      },
    },
    serve: {
      rawName: "serve",
      name: "serve [entries...]",
      alias: ["server", "s"],
      description: "Run the webpack dev server and watch for source file changes while serving.",
      usage: "[entries...] [options]",
      dependencies: [WEBPACK_PACKAGE, WEBPACK_DEV_SERVER_PACKAGE],
      preload: async () => {
        const webpack = await this.loadWebpack();
        const devServer = await this.loadWebpackDevServer();

        return { webpack, devServer };
      },
      options: (cmd) => {
        const { webpack, devServer } = cmd.context;
        const webpackOptions = this.schemaToOptions(webpack, undefined, [
          ...this.#CLIOptions,
          {
            name: "dev-server-per-compiler",
            configs: [
              {
                type: "enum",
                values: [true],
              },
            ],
            description:
              "Serve each compiler only by the dev server from its own configuration in multi-compiler mode, instead of serving all compilers by every dev server.",
            hidden: false,
          },
        ]);
        // @ts-expect-error different versions of the `Schema` type
        const devServerOptions = this.schemaToOptions(webpack, devServer.schema, undefined, {
          hidden: false,
          negativeHidden: false,
        });

        return [...webpackOptions, ...devServerOptions];
      },
      action: async (entries: string[], options: CommanderArgs, cmd) => {
        const { webpack, devServer } = cmd.context;
        const webpackCLIOptions: Options = { webpack, isWatchingLikeCommand: true };
        const devServerCLIOptions: CommanderArgs = {};
        // Derive the built-in option names from the cached argument metadata
        // instead of retaining the full option arrays for the whole session.
        const webpackOptionNames = new Set([
          ...this.#CLIOptions.map((option) => option.name),
          ...Object.keys(this.#getArguments(webpack, undefined)),
        ]);

        for (const optionName in options) {
          const kebabedOption = this.toKebabCase(optionName);
          const isBuiltInOption = webpackOptionNames.has(kebabedOption);

          if (isBuiltInOption) {
            webpackCLIOptions[optionName as keyof Options] = options[optionName];
          } else {
            devServerCLIOptions[optionName] = options[optionName];
          }
        }

        if (entries.length > 0) {
          webpackCLIOptions.entry = [...entries, ...(options.entry || [])];
        }

        webpackCLIOptions.argv = {
          ...options,
          env: { WEBPACK_SERVE: true, ...options.env },
        };

        const DevServer: DevServerConstructor = devServer;
        // @ts-expect-error different versions of the `Schema` type
        const devServerArgs = this.#getArguments(webpack, devServer.schema);
        const getDevServerOptions = (
          devServerOptions: DevServerConfiguration | undefined,
        ): DevServerConfiguration => {
          // Configurations can share options, so a port assigned to one isn't used by others
          const configuration: DevServerConfiguration = { ...devServerOptions };
          const args: Record<string, WebpackArgument> = {};
          const values: ProcessedArguments = {};

          for (const name of Object.keys(options)) {
            if (name === "argv") continue;

            const kebabName = this.toKebabCase(name);
            const arg = devServerArgs[kebabName];

            if (arg) {
              args[name] = arg;
              // We really don't know what the value is
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              values[name] = options[name as keyof Options] as any;
            }
          }

          if (Object.keys(values).length > 0) {
            this.#processArguments(webpack, args, configuration, values);
          }

          return configuration;
        };
        const usedPorts: number[] = [];
        const validatePort = (port: DevServerConfiguration["port"]): void => {
          if (port && port !== "auto") {
            const portNumber = Number(port);

            if (usedPorts.includes(portNumber)) {
              throw new Error(
                "Unique ports must be specified for each devServer option in your webpack configuration. Alternatively, run only 1 devServer config using the --config-name flag to specify your desired config.",
              );
            }

            usedPorts.push(portNumber);
          }
        };

        // TODO in the next major release, require `webpack-dev-server@6` and remove the `else` branch
        if (typeof (DevServer.prototype as { apply?: unknown }).apply === "function") {
          // TODO in the next major release, use `DevServer` directly, the cast is only
          // needed for `webpack-dev-server@5` typings, which lack the plugin constructor
          const DevServerPlugin = DevServer as unknown as new (options: DevServerConfiguration) => {
            apply(compiler: Compiler | MultiCompiler): void;
            listen(): Promise<void>;
          };
          type DevServerPluginInstance = InstanceType<typeof DevServerPlugin>;

          // `webpack-dev-server` is a dual package, so a configuration which uses `require()`
          // gets another class than the CLI, which uses `import()`
          const isDevServerPlugin = (plugin: unknown): plugin is DevServerPluginInstance => {
            if (plugin instanceof DevServer) {
              return true;
            }

            if (typeof plugin !== "object" || plugin === null) {
              return false;
            }

            const { apply, listen, start, stop } = plugin as Record<string, unknown>;
            const PluginConstructor = (plugin as { constructor?: Record<string, unknown> })
              .constructor;

            return (
              typeof apply === "function" &&
              typeof listen === "function" &&
              typeof start === "function" &&
              typeof stop === "function" &&
              typeof PluginConstructor?.getFreePort === "function" &&
              typeof PluginConstructor?.getHostname === "function"
            );
          };
          const getDevServerPlugins = (plugins: unknown): DevServerPluginInstance[] =>
            Array.isArray(plugins) ? plugins.filter(isDevServerPlugin) : [];
          // TODO remove it when webpack-dev-server reports listen failures to the compiler
          // A dev server only logs a failure to listen, e.g. a port already in use, and the
          // CLI would keep watching without it, so exit like dev servers without plugin
          // support do
          const exitOnListenFailure = (
            plugin: DevServerPluginInstance,
            compiler: Compiler | MultiCompiler,
          ): void => {
            const { listen } = plugin;

            plugin.listen = () =>
              listen.call(plugin).catch((error: unknown) => {
                process.exitCode = 2;

                compiler.close(() => {
                  process.exit();
                });

                throw error;
              });
          };
          let rawMultiCompilerPlugins: unknown;

          const compiler = await this.createCompiler(
            webpackCLIOptions,
            await this.#createWebpackCallback(webpackCLIOptions),
            (configOptions) => {
              const isMultiConfiguration = this.isMultipleConfiguration(configOptions);

              rawMultiCompilerPlugins = isMultiConfiguration ? configOptions.plugins : undefined;

              // The CLI drives compilation like the `watch` command
              for (const configuration of isMultiConfiguration ? configOptions : [configOptions]) {
                configuration.watch = true;
              }
            },
            // Dev server options are read from the created compiler, so options set by plugins
            // are respected, it runs before the compilation starts
            async (compiler) => {
              const compilers = this.isMultipleCompiler(compiler) ? compiler.compilers : [compiler];
              const userMultiCompilerServers = getDevServerPlugins(rawMultiCompilerPlugins);
              // A compiler which already has a dev server in `plugins` is served by it, adding
              // another one would serve it with different, e.g. less restrictive, options
              const compilersWithUserServers = new Set<Compiler>();
              let hasUserServers = userMultiCompilerServers.length > 0;

              for (const userServer of userMultiCompilerServers) {
                exitOnListenFailure(userServer, compiler);
              }

              for (const childCompiler of compilers) {
                for (const userServer of getDevServerPlugins(childCompiler.options.plugins)) {
                  exitOnListenFailure(userServer, compiler);
                  compilersWithUserServers.add(childCompiler);
                  hasUserServers = true;
                }
              }

              // Compilers with `devServer`, otherwise the first one unless a dev server from
              // `plugins` runs, a dev server of the multi compiler serves every compiler
              let candidates = compilers.filter((childCompiler) => childCompiler.options.devServer);

              if (userMultiCompilerServers.length > 0) {
                candidates = [];
              } else if (candidates.length === 0 && !hasUserServers) {
                candidates = [compilers[0]];
              }

              const devServers = candidates
                .filter(
                  (childCompiler) =>
                    (childCompiler.options.devServer as unknown) !== false &&
                    !compilersWithUserServers.has(childCompiler),
                )
                .map((childCompiler) => {
                  const devServerOptions = getDevServerOptions(
                    childCompiler.options.devServer as DevServerConfiguration,
                  );

                  // Validate all explicit ports before assigning automatic ones
                  validatePort(devServerOptions.port);

                  return { compiler: childCompiler, devServerOptions };
                });

              if (devServers.length === 0) {
                if (!hasUserServers) {
                  this.logger.error("No dev server configurations to run");
                  process.exit(2);
                }

                if (
                  Object.keys(options).some(
                    (name) => name !== "argv" && devServerArgs[this.toKebabCase(name)],
                  )
                ) {
                  this.logger.error(
                    "Dev server options from the command line can't be applied to a webpack-dev-server from 'plugins' of your webpack configuration, set them in its options instead.",
                  );
                  process.exit(2);
                }

                return;
              }

              // A dev server of the multi compiler would also serve compilers which already
              // have their own dev server, so every dev server serves only its own compiler then
              const isDevServerPerCompiler =
                compilers.length === 1 || Boolean(options.devServerPerCompiler) || hasUserServers;

              const basePort = process.env.WEBPACK_DEV_SERVER_BASE_PORT;
              let nextBasePort = Number.parseInt(basePort ?? "8080", 10);

              for (const { compiler: childCompiler, devServerOptions } of devServers) {
                // Servers select ports before any of them listens, so they can't do it themselves
                if (
                  devServers.length > 1 &&
                  !devServerOptions.ipc &&
                  (typeof devServerOptions.port === "undefined" || devServerOptions.port === "auto")
                ) {
                  const host = await DevServer.getHostname(devServerOptions.host as string);

                  // The dev server searches for a free port from the base one
                  do {
                    process.env.WEBPACK_DEV_SERVER_BASE_PORT = String(nextBasePort);
                    devServerOptions.port = Number(await DevServer.getFreePort("auto", host));
                    nextBasePort = devServerOptions.port + 1;
                  } while (usedPorts.includes(devServerOptions.port));

                  usedPorts.push(devServerOptions.port);
                }

                // By default, every dev server serves all compilers, the same as dev servers
                // without plugin support do. The CLI handles signals and closes the compiler.
                const plugin = new DevServerPlugin({
                  ...devServerOptions,
                  setupExitSignals: false,
                });

                exitOnListenFailure(plugin, compiler);
                plugin.apply(isDevServerPerCompiler ? childCompiler : compiler);
              }

              if (typeof basePort === "undefined") {
                delete process.env.WEBPACK_DEV_SERVER_BASE_PORT;
              } else {
                process.env.WEBPACK_DEV_SERVER_BASE_PORT = basePort;
              }

              // The middleware leaves printing stats to the CLI, the first dev server wins
              for (const childCompiler of compilers) {
                const devServer = isDevServerPerCompiler
                  ? devServers.find((item) => item.compiler === childCompiler)
                  : devServers[0];
                const middlewareStats = devServer?.devServerOptions.devMiddleware?.stats;

                if (typeof middlewareStats !== "undefined") {
                  (childCompiler.options as Configuration).stats = middlewareStats;
                  this.#setupStats(childCompiler.options as Configuration);
                }
              }
            },
          );

          // Closing the compiler stops dev servers, failures keep the exit code
          this.#setupGracefulShutdown(compiler, true);

          if (this.#needWatchStdin(compiler)) {
            process.stdin.on("end", () => {
              compiler.close(() => {
                process.exit();
              });
            });
            process.stdin.resume();
          }
        } else {
          const compiler = await this.createCompiler(webpackCLIOptions);

          if (!compiler) {
            return;
          }

          if (options.devServerPerCompiler) {
            this.logger.warn(
              "The '--dev-server-per-compiler' option requires webpack-dev-server with plugin support (v6 or later), all compilers will be served by every dev server.",
            );
          }

          const servers: InstanceType<DevServerConstructor>[] = [];

          if (this.#needWatchStdin(compiler)) {
            process.stdin.on("end", () => {
              Promise.all(servers.map((server) => server.stop())).then(() => {
                process.exit(0);
              });
            });
            process.stdin.resume();
          }

          const compilers = this.isMultipleCompiler(compiler) ? compiler.compilers : [compiler];
          const possibleCompilers = compilers.filter((compiler) => compiler.options.devServer);
          const compilersForDevServer =
            possibleCompilers.length > 0 ? possibleCompilers : [compilers[0]];

          for (const compilerForDevServer of compilersForDevServer) {
            if (compilerForDevServer.options.devServer === false) {
              continue;
            }

            const devServerConfiguration = getDevServerOptions(
              compilerForDevServer.options.devServer,
            );

            validatePort(devServerConfiguration.port);

            try {
              const server = new DevServer(devServerConfiguration, compiler);

              await server.start();

              servers.push(server as unknown as InstanceType<DevServerConstructor>);
            } catch (error) {
              if (this.isValidationError(error as Error)) {
                this.logger.error((error as Error).message);
              } else {
                this.logger.error(error);
              }

              process.exit(2);
            }
          }

          if (servers.length === 0) {
            this.logger.error("No dev server configurations to run");
            process.exit(2);
          }
        }
      },
    },
    help: {
      rawName: "help",
      name: "help [command] [option]",
      alias: "h",
      description: "Display help for commands and options.",
      action: () => {
        // Nothing, just stub
      },
    },
    version: {
      rawName: "version",
      name: "version",
      alias: "v",
      usage: "[options]",
      description:
        "Output the version number of 'webpack', 'webpack-cli' and 'webpack-dev-server' and other packages.",
      options: [
        {
          name: "output",
          alias: "o",
          configs: [
            {
              type: "string",
            },
          ],
          description: "To get the output in a specified format (accept json or markdown)",
          hidden: false,
        },
      ],
      action: async (options: { output?: string }) => {
        // `--output json|markdown` stays machine-readable and unframed.
        if (options.output) {
          this.logger.raw(await this.#renderVersion(options));
          return;
        }

        await this.#frame(
          { name: "version", description: "Installed package versions." },
          async () => this.logger.raw(await this.#renderVersion(options)),
        );
      },
    },
    info: {
      rawName: "info",
      name: "info",
      alias: "i",
      usage: "[options]",
      description: "Outputs information about your system.",
      options: [
        {
          name: "output",
          alias: "o",
          configs: [
            {
              type: "string",
            },
          ],
          description: "To get the output in a specified format (accept json or markdown)",
          hidden: false,
        },
        {
          name: "additional-package",
          alias: "a",
          configs: [{ type: "string" }],
          multiple: true,
          description: "Adds additional packages to the output",
          hidden: false,
        },
      ],
      action: async (options: { output?: string; additionalPackage?: string[] }) => {
        const info = await this.#getInfoOutput(options);

        // `--output json|markdown` stays machine-readable and unframed.
        if (options.output) {
          this.logger.raw(info);
          return;
        }

        await this.#frame(
          { name: "info", description: "System and environment information." },
          () => this.logger.raw(this.#renderEnvinfo(info)),
        );
      },
    },
    configtest: {
      rawName: "configtest",
      name: "configtest [config-path]",
      alias: "t",
      description: "Validate a webpack configuration.",
      dependencies: [WEBPACK_PACKAGE],
      options: [],
      preload: async () => {
        const webpack = await this.loadWebpack();
        return { webpack };
      },
      action: async (configPath: string | undefined, _options: CommanderArgs, cmd) => {
        const { webpack } = cmd.context;
        const env: Env = {};
        const argv: Argv = { env };
        const config = await this.loadConfig(
          configPath ? { env, argv, webpack, config: [configPath] } : { env, argv, webpack },
        );
        const configPaths = new Set<string>();

        if (Array.isArray(config.options)) {
          for (const options of config.options) {
            const loadedConfigPaths = config.path.get(options);

            if (loadedConfigPaths) {
              for (const path of loadedConfigPaths) configPaths.add(path);
            }
          }
        } else if (config.path.get(config.options)) {
          const loadedConfigPaths = config.path.get(config.options);

          if (loadedConfigPaths) {
            for (const path of loadedConfigPaths) configPaths.add(path);
          }
        }

        await this.#frame(
          { name: "configtest", description: "Validating your webpack configuration." },
          () => {
            if (configPaths.size === 0) {
              this.#status("error", "No configuration found.");
              process.exit(2);
            }

            this.#status("info", `Validating: ${[...configPaths].join(", ")}`);

            try {
              cmd.context.webpack.validate(config.options);
            } catch (error) {
              this.#status(
                "error",
                this.isValidationError(error as Error)
                  ? (error as Error).message
                  : String(error instanceof Error ? error.message : error),
              );
              process.exit(2);
            }

            this.#status("success", "No validation errors found.");
          },
        );
      },
    },
    complete: {
      rawName: "complete",
      name: "complete [shell]",
      alias: [],
      description: "Generate shell completion scripts.",
      action: () => {
        // Display-only stub for `--help`. Completion requests are handled in `run()`
        // before parse so the completion adapter can inspect the loaded command tree.
      },
    },
  };

  #isCommand<A = void, O extends CommanderArgs = CommanderArgs, C extends Context = Context>(
    input: string,
    commandOptions: CommandOptions<A, O, C>,
  ) {
    const longName = commandOptions.rawName;

    if (input === longName) {
      return true;
    }

    if (commandOptions.alias) {
      if (Array.isArray(commandOptions.alias)) {
        return commandOptions.alias.includes(input);
      }
      return commandOptions.alias === input;
    }

    return false;
  }

  #findCommandByName(name: string) {
    return this.program.commands.find(
      (command) => name === command.name() || command.aliases().includes(name),
    );
  }

  async #loadCommandByName(commandName: string): Promise<Command | undefined> {
    if (this.#isCommand(commandName, this.#commands.build)) {
      return await this.makeCommand(this.#commands.build);
    } else if (this.#isCommand(commandName, this.#commands.serve)) {
      return await this.makeCommand(this.#commands.serve);
    } else if (this.#isCommand(commandName, this.#commands.watch)) {
      return await this.makeCommand(this.#commands.watch);
    } else if (this.#isCommand(commandName, this.#commands.help)) {
      // Stub for the `help` command
      return await this.makeCommand(this.#commands.help);
    } else if (this.#isCommand(commandName, this.#commands.version)) {
      return await this.makeCommand(this.#commands.version);
    } else if (this.#isCommand(commandName, this.#commands.info)) {
      return await this.makeCommand(this.#commands.info);
    } else if (this.#isCommand(commandName, this.#commands.configtest)) {
      return await this.makeCommand(this.#commands.configtest);
    } else if (this.#isCommand(commandName, this.#commands.complete)) {
      return await this.makeCommand(this.#commands.complete);
    }

    const pkg: string = commandName;

    type Instantiable<
      InstanceType = unknown,
      ConstructorParameters extends unknown[] = unknown[],
    > = new (...args: ConstructorParameters) => InstanceType & { apply(cli: WebpackCLI): Command };

    let LoadedCommand: Instantiable<() => void>;

    try {
      LoadedCommand = (await import(pkg)).default;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ERR_MODULE_NOT_FOUND") {
        this.logger.error(`Unable to load '${pkg}' command`);
        this.logger.error(error);
        process.exit(2);
      }

      return;
    }

    let externalCommand: Command;

    try {
      const command = new LoadedCommand();
      externalCommand = await command.apply(this);
    } catch (error) {
      this.logger.error(`Unable to load '${pkg}' command`);
      this.logger.error(error);
      process.exit(2);
    }

    return externalCommand;
  }

  #completionRequest(
    args: readonly string[],
    parseOptions?: ParseOptions,
  ): { words: string[] } | undefined {
    const userArgs = parseOptions?.from === "user" ? args : args.slice(2);

    if (userArgs.find((arg) => arg !== "--" && !arg.startsWith("-")) !== "complete") {
      return;
    }

    // `complete -- <words>` asks what to suggest for `<words>`; `complete <shell>`
    // only prints a script and has no words to resolve.
    const separator = userArgs.indexOf("--");

    return { words: separator === -1 ? [] : userArgs.slice(separator + 1) };
  }

  async #prepareCompletions(words: string[]): Promise<void> {
    // Register every option (same as `--help`) so tab can inspect the full tree.
    this.program.forHelp = true;

    await Promise.all(
      Object.values(this.#commands)
        .filter((command) => command.rawName !== "complete")
        .map((command) => this.#loadCommandByName(command.rawName)),
    );

    let tab: typeof import("@bomb.sh/tab/commander").default;

    try {
      ({ default: tab } = await import("@bomb.sh/tab/commander"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ERR_MODULE_NOT_FOUND") {
        throw error;
      }

      // The shell runs `complete -- <words>` on every keypress, so a missing
      // optional package stays silent there and only reports when asked for a script.
      if (words.length === 0) {
        this.logger.error(
          `For using '${this.colors.green("complete")}' command you need to install: '${this.colors.green(COMPLETION_PACKAGE)}' package.`,
        );
        process.exit(2);
      }

      process.exit(0);
    }

    this.#attachCompletionHandlers(tab(this.program), words);
  }

  #attachCompletionHandlers(completion: RootCommand, words: string[]): void {
    const helpOption = completion.options.get("help");

    if (helpOption) {
      helpOption.handler = (complete) => {
        complete("verbose", "Show all available commands and options");
      };
    }

    const outputHandler = (complete: (value: string, description: string) => void) => {
      complete("json", "JSON output");
      complete("markdown", "Markdown output");
    };

    for (const name of ["info", "version"]) {
      const outputOption = completion.commands.get(name)?.options.get("output");

      if (outputOption) {
        outputOption.handler = outputHandler;
      }
    }

    const progressHandler = (complete: (value: string, description: string) => void) => {
      complete("profile", "Capture profiling data");
    };

    for (const name of ["build", "watch", "serve"]) {
      const progressOption = completion.commands.get(name)?.options.get("progress");

      if (progressOption) {
        progressOption.handler = progressHandler;
      }
    }

    const completeCommand = completion.commands.get("complete");
    const shellArg = completeCommand?.arguments.get("shell");

    if (shellArg) {
      shellArg.handler = (complete) => {
        complete("zsh", "Zsh");
        complete("bash", "Bash");
        complete("fish", "Fish");
        complete("powershell", "PowerShell");
      };
    }

    // The command already typed, e.g. `b` in `complete -- b --mode=`. The last word
    // is still being written — `complete -- b` is completing `b` itself, which must
    // stay a prefix of `build` so the shell expands it instead of matching an alias.
    const requested = words.slice(0, -1).find((word) => word !== "--" && !word.startsWith("-"));

    for (const command of this.program.commands) {
      const tabCommand = completion.commands.get(command.name());

      if (!tabCommand) {
        continue;
      }

      // Commands are registered under their name, so an alias resolves to nothing.
      // Only the requested one is registered, to keep aliases out of the suggestions.
      if (requested && requested !== command.name() && command.aliases().includes(requested)) {
        completion.commands.set(requested, tabCommand);
      }

      // Global options stay on the root command, yet they are accepted after a
      // command too, so offer them there as well (e.g. `webpack build --col`).
      for (const [name, option] of completion.options) {
        if (!tabCommand.options.has(name)) {
          tabCommand.options.set(name, option);
        }
      }

      for (const option of command.options) {
        const longName = option.long?.slice(2);

        if (!longName) {
          continue;
        }

        const { configs } = option as Option & { configs?: ArgumentConfig[] };

        if (!configs) {
          continue;
        }

        const values: string[] = [];

        for (const config of configs) {
          if (config.type !== "enum" || !config.values) {
            continue;
          }

          for (const value of config.values) {
            if (typeof value === "string") {
              values.push(value);
            }
          }
        }

        if (values.length === 0) {
          continue;
        }

        const tabOption = tabCommand.options.get(longName);

        if (tabOption) {
          tabOption.handler = (complete) => {
            for (const value of values) {
              complete(value, "");
            }
          };
        }
      }
    }
  }

  async run(args: readonly string[], parseOptions?: ParseOptions) {
    // Default `--color` and `--no-color` options

    const self: WebpackCLI = this;

    // Register own exit
    this.program.exitOverride((error) => {
      if (error.exitCode === 0) {
        process.exit(0);
        return;
      }

      if (error.code === "commander.unknownOption") {
        let name = error.message.match(/'(.+)'/) as string | null;

        if (name) {
          name = name[1].slice(2);

          if (name.includes("=")) {
            [name] = name.split("=", 1);
          }

          const { operands } = this.program.parseOptions(this.program.args);
          const operand =
            typeof operands[0] !== "undefined" ? operands[0] : this.#commands.build.rawName;

          if (operand) {
            const command = this.#findCommandByName(operand);

            if (!command) {
              this.logger.error(`Can't find and load command '${operand}'`);
              this.logger.error("Run 'webpack --help' to see available commands and options");
              process.exit(2);
            }

            const { allOptionNames } = command as Command & { allOptionNames?: string[] };
            const candidateNames =
              allOptionNames ??
              command.options
                .filter((option) => !(option as Option & { internal?: boolean }).internal)
                .map((option) => option.long?.slice(2) as string);

            for (const candidate of candidateNames) {
              if (candidate && WebpackCLI.#distance(name, candidate) < 3) {
                this.logger.error(`Did you mean '--${candidate}'?`);
              }
            }
          }
        }
      }

      this.logger.error("Run 'webpack --help' to see available commands and options");
      process.exit(2);
    });

    this.program.option("--color", "Enable colors on console.");
    this.program.on("option:color", function color(this: Command) {
      const { color } = this.opts();

      self.#isColorSupportChanged = color;
      self.colors = self.#createColors(color);
    });
    this.program.option("--no-color", "Disable colors on console.");
    this.program.on("option:no-color", function noColor(this: Command) {
      const { color } = this.opts();

      self.#isColorSupportChanged = color;
      self.colors = self.#createColors(color);
    });

    this.program.option(
      "-v, --version",
      "Output the version number of 'webpack', 'webpack-cli' and 'webpack-dev-server' and other packages.",
    );

    // webpack-cli has it's own logic for showing suggestions
    this.program.showSuggestionAfterError(false);

    // Suppress the default help option
    this.program.helpOption(false);
    // Suppress the default help command
    this.program.helpCommand(false);
    this.program.option("-h, --help [verbose]", "Display help for commands and options.");

    // Basic command for lazy loading other commands
    // By default we don't load any commands and options, commands and options registration takes a lot of time instead we load them lazily
    // That is why we need to set `allowUnknownOption` to `true`, otherwise commander will not work
    this.program.allowUnknownOption(true);
    // For lazy loading other commands too
    this.program.allowExcessArguments(true);
    this.program.action(async (options) => {
      const { operands, unknown } = this.program.parseOptions(this.program.args);

      // Remember the flag tokens so command setup only registers options that
      // are actually used (see `#neededOptionNames`).
      this.#argvForParsing = unknown;

      const defaultCommandNameToRun = this.#commands.build.rawName;
      const hasOperand = typeof operands[0] !== "undefined";
      const operand = hasOperand ? operands[0] : defaultCommandNameToRun;
      const isHelpOption = typeof options.help !== "undefined";
      const isHelpCommandSyntax = this.#isCommand(operand, this.#commands.help);

      if (isHelpOption || isHelpCommandSyntax) {
        let isVerbose = false;

        if (isHelpOption && typeof options.help === "string") {
          if (options.help !== "verbose") {
            this.logger.error("Unknown value for '--help' option, please use '--help=verbose'");
            process.exit(2);
          }

          isVerbose = true;
        }

        this.program.forHelp = true;

        const optionsForHelp = [
          ...(isHelpOption && hasOperand ? [operand] : []),
          ...operands.slice(1),
          ...unknown,
          ...(isHelpCommandSyntax && typeof options.color !== "undefined"
            ? [options.color ? "--color" : "--no-color"]
            : []),
          ...(isHelpCommandSyntax && typeof options.version !== "undefined" ? ["--version"] : []),
        ];

        await this.#outputHelp(optionsForHelp, isVerbose, isHelpCommandSyntax, this.program);
      }

      const isVersionOption = typeof options.version !== "undefined";

      if (isVersionOption) {
        const info = await this.#renderVersion();

        this.logger.raw(info);
        process.exit(0);
      }

      let isKnownCommand = false;

      for (const command of Object.values(this.#commands)) {
        if (
          command.rawName === operand ||
          (Array.isArray(command.alias)
            ? command.alias.includes(operand)
            : command.alias === operand)
        ) {
          isKnownCommand = true;
          break;
        }
      }

      let command: Command | undefined;
      let commandOperands = operands.slice(1);

      if (isKnownCommand) {
        command = await this.#loadCommandByName(operand);
      } else {
        let isEntrySyntax: boolean;

        try {
          await fs.promises.access(operand, fs.constants.F_OK);
          isEntrySyntax = true;
        } catch {
          isEntrySyntax = false;
        }

        if (isEntrySyntax) {
          commandOperands = operands;

          command = await this.#loadCommandByName(defaultCommandNameToRun);
        } else {
          // Try to load external command
          try {
            command = await this.#loadCommandByName(operand);
          } catch {
            // Nothing
          }

          if (!command) {
            this.logger.error(`Unknown command or entry '${operand}'`);

            const found = Object.values(this.#commands).find(
              (commandOptions) => WebpackCLI.#distance(operand, commandOptions.rawName) < 3,
            );

            if (found) {
              this.logger.error(
                `Did you mean '${found.rawName}' (alias '${Array.isArray(found.alias) ? found.alias.join(", ") : found.alias}')?`,
              );
            }

            this.logger.error("Run 'webpack --help' to see available commands and options");
            process.exit(2);
          }
        }
      }

      if (!command) {
        throw new Error(
          `Internal error: Registered command "${operand}" is missing an action handler.`,
        );
      }

      await command.parseAsync([...commandOperands, ...unknown], { from: "user" });
    });

    const completionRequest = this.#completionRequest(args, parseOptions);

    if (completionRequest) {
      await this.#prepareCompletions(completionRequest.words);
    }

    await this.program.parseAsync(args, parseOptions);
  }

  // Finds the highest-priority default config file by reading each candidate directory once (case-insensitively) and confirming with `access`, instead of probing every `<name><ext>` combination separately.
  async #findDefaultConfigFile(): Promise<string | undefined> {
    // Popular extensions, tried first. The common case (e.g. `webpack.config.js`)
    // matches here, so `interpret` is never loaded — see `getExoticExtensions`.
    const commonExtensions = [".js", ".mjs", ".cjs", ".ts", ".cts", ".mts"];

    // `interpret`'s extra extensions (e.g. `.coffee`) are only needed when no
    // common-extension config exists, so defer importing it until then.
    let exoticExtensions: string[] | undefined;
    const getExoticExtensions = async () => {
      if (typeof exoticExtensions === "undefined") {
        const interpret = await import("interpret");
        const common = new Set(commonExtensions);

        exoticExtensions = Object.keys(interpret.extensions).filter((ext) => !common.has(ext));
      }

      return exoticExtensions;
    };

    const directoryEntriesCache = new Map<string, Set<string> | null>();
    const readDirectoryEntries = async (directory: string) => {
      let entries = directoryEntriesCache.get(directory);

      if (typeof entries === "undefined") {
        try {
          entries = new Set(
            (await fs.promises.readdir(directory)).map((entry) => entry.toLowerCase()),
          );
        } catch {
          entries = null;
        }

        directoryEntriesCache.set(directory, entries);
      }

      return entries;
    };

    const findInExtensions = async (
      resolvedBase: string,
      basename: string,
      entries: Set<string> | null,
      extensions: string[],
    ): Promise<string | undefined> => {
      for (const ext of extensions) {
        // Skip candidates absent from the listing, but when the directory can't be listed (`entries` is `null`) probe every candidate directly.
        if (entries && !entries.has((basename + ext).toLowerCase())) {
          continue;
        }

        const candidate = resolvedBase + ext;

        // Confirm with `access` to preserve exact existence semantics (e.g.
        // broken symlinks are listed by `readdir` but fail `access`).
        try {
          await fs.promises.access(candidate, fs.constants.F_OK);
          return candidate;
        } catch {
          // Listed but not accessible, keep looking
        }
      }

      return undefined;
    };

    // Order defines the priority, in decreasing order. Within each filename,
    // common extensions take priority over the exotic ones (matching the
    // previous combined ordering).
    for (const filename of DEFAULT_CONFIGURATION_FILES) {
      const resolvedBase = path.resolve(filename);
      const entries = await readDirectoryEntries(path.dirname(resolvedBase));
      const basename = path.basename(resolvedBase);

      const common = await findInExtensions(resolvedBase, basename, entries, commonExtensions);

      if (common) {
        return common;
      }

      const exotic = await findInExtensions(
        resolvedBase,
        basename,
        entries,
        await getExoticExtensions(),
      );

      if (exotic) {
        return exotic;
      }
    }

    return undefined;
  }

  async loadConfig(options: Options) {
    const disableInterpret =
      typeof options.disableInterpret !== "undefined" && options.disableInterpret;

    const loadConfigByPath = async (
      configPath: string,
      argv: Argv = { env: {} },
    ): Promise<{ options: Configuration | MultiConfiguration; path: string }> => {
      type CallableWebpackConfiguration<T> = (env: Env, argv: Argv) => T;
      type LoadableWebpackConfiguration = PotentialPromise<
        | Configuration
        | MultiConfiguration
        | CallableWebpackConfiguration<Configuration | MultiConfiguration>
        // TODO revisit this support in future
        | CallableWebpackConfiguration<Configuration>[]
      >;

      let options: LoadableWebpackConfiguration | undefined;

      const isFileURL = configPath.startsWith("file://");

      try {
        const ext = path.extname(configPath).toLowerCase();
        const dataFormatLoader = DATA_FORMAT_LOADERS[ext];

        if (dataFormatLoader) {
          // Non-JavaScript formats cannot be `import(...)`ed, so parse them
          // directly and skip the doomed dynamic import attempt entirely.
          const configFilePath = isFileURL ? fileURLToPath(configPath) : path.resolve(configPath);
          let parser: Record<string, (source: string) => unknown>;

          try {
            // Resolve the parser from the configuration file's location (so it
            // is picked up from the user's project rather than from webpack-cli),
            // then load it asynchronously via `import(...)`.
            const parserPath = createRequire(configFilePath).resolve(dataFormatLoader.package);
            const parserModule = await import(pathToFileURL(parserPath).href);

            parser = (parserModule.default ?? parserModule) as Record<
              string,
              (source: string) => unknown
            >;
          } catch {
            this.logger.error(`Unable to load the '${configFilePath}' configuration file.`);
            this.logger.error(
              `Loading '${ext}' configuration files requires the '${dataFormatLoader.package}' package, which is not installed. Please install it, e.g. \`npm install --save-dev ${dataFormatLoader.package}\`.`,
            );
            process.exit(2);
          }

          // Reading/parsing errors propagate to the handler below, which
          // reports `Failed to load '<config>' config`.
          const source = await fs.promises.readFile(configFilePath, "utf8");

          options = parser[dataFormatLoader.method](source) as LoadableWebpackConfiguration;
        } else {
          let loadingError;

          try {
            options = (await import(isFileURL ? configPath : pathToFileURL(configPath).href))
              .default;
          } catch (err) {
            if (this.isValidationError(err) || process.env?.WEBPACK_CLI_FORCE_LOAD_ESM_CONFIG) {
              throw err;
            }

            loadingError = err;
          }

          // Fallback logic when we can't use `import(...)`. `interpret`/`rechoir`
          // still handle the JavaScript variants (`.ts`, `.coffee`,
          // `.babel.js`, ...). This path is planned to be removed once those
          // formats are loaded natively as well.
          if (loadingError) {
            const configFilePath = isFileURL ? fileURLToPath(configPath) : path.resolve(configPath);
            const { jsVariants, extensions } = await import("interpret");

            let interpreted = Object.keys(jsVariants).find((variant) => variant === ext);

            if (!interpreted && ext.endsWith(".cts")) {
              interpreted = jsVariants[".ts"] as string;
            }

            // `tsx` is missing from `interpret`'s loader tables, and it cannot
            // be added there: its `tsx/cjs` entry point exists only in the
            // package's `exports` map, which `rechoir`'s resolver does not
            // support. Register it manually instead, resolved from the
            // configuration file's location so the user's copy is picked up.
            // Requiring `tsx/cjs` installs its require hook as a side effect.
            const registerTsxLoader = (): Error | undefined => {
              try {
                createRequire(configFilePath)("tsx/cjs");

                return undefined;
              } catch (err) {
                // `throw` may raise non-`Error` values; normalize so the
                // error-reporting path can rely on `.message`.
                return err instanceof Error ? err : new Error(String(err));
              }
            };

            if (interpreted && !disableInterpret) {
              const rechoir: Rechoir = (await import("rechoir")).default;

              try {
                rechoir.prepare(extensions, configPath);
              } catch (error) {
                // The loaders known to `interpret` take priority; `tsx` is
                // only tried once all of them have failed.
                const isTsxLoadable = TSX_LOADABLE_EXTENSIONS.has(ext);
                const tsxFailure = isTsxLoadable ? registerTsxLoader() : undefined;

                if (!isTsxLoadable || tsxFailure) {
                  if ((error as RechoirError)?.failures) {
                    this.logger.error(`Unable to load '${configPath}'`);
                    this.logger.error((error as RechoirError).message);
                    for (const failure of (error as RechoirError).failures) {
                      this.logger.error(failure.error.message);
                    }
                    if (tsxFailure) {
                      // Only the first line — `require` errors append a noisy
                      // "Require stack" to the message.
                      const [tsxFailureReason] = tsxFailure.message.split("\n", 1);
                      this.logger.error(tsxFailureReason);
                    }
                    this.logger.error("Please install one of them");
                    process.exit(2);
                  }
                  this.logger.error(error);
                  process.exit(2);
                }
              }
            } else if (TSX_LOADABLE_EXTENSIONS.has(ext) && !disableInterpret) {
              // `.mts` has no entry in `interpret`'s tables, so `tsx` is the
              // only loader we can offer. Best effort: when it is missing, the
              // `require()` below fails and the original errors are reported,
              // exactly as before.
              registerTsxLoader();
            }

            try {
              options = require(configFilePath);
            } catch (err) {
              if (this.isValidationError(err)) {
                throw err;
              }

              throw new ConfigurationLoadingError([loadingError, err]);
            }
          }
        }

        // To handle `babel`/`module.exports.default = {};`
        if (options && typeof options === "object" && "default" in options) {
          options = options.default as LoadableWebpackConfiguration | undefined;
        }

        if (!options) {
          this.logger.warn(
            `Default export is missing or nullish at (from ${configPath}). Webpack will run with an empty configuration. Please double-check that this is what you want. If you want to run webpack with an empty config, \`export {}\`/\`module.exports = {};\` to remove this warning.`,
          );

          options = {};
        }
      } catch (error) {
        if (error instanceof ConfigurationLoadingError) {
          this.logger.error(`Failed to load '${configPath}' config\n${error.message}`);
        } else {
          this.logger.error(`Failed to load '${configPath}' config`);
          this.logger.error(error);
        }

        process.exit(2);
      }

      if (Array.isArray(options)) {
        const optionsArray: LoadableWebpackConfiguration[] = options;
        await Promise.all(
          optionsArray.map(async (_, i) => {
            if (
              this.isPromise<Configuration | CallableWebpackConfiguration<Configuration>>(
                optionsArray[i] as Promise<
                  Configuration | CallableWebpackConfiguration<Configuration>
                >,
              )
            ) {
              optionsArray[i] = await optionsArray[i];
            }
            // `Promise` may return `Function`
            if (this.isFunction(optionsArray[i])) {
              // when config is a function, pass the env from args to the config function
              optionsArray[i] = await optionsArray[i](argv.env, argv);
            }
          }),
        );
        options = optionsArray as MultiConfiguration;
      } else {
        if (
          this.isPromise<LoadableWebpackConfiguration>(
            options as Promise<LoadableWebpackConfiguration>,
          )
        ) {
          options = await options;
        }

        // `Promise` may return `Function`
        if (this.isFunction(options)) {
          // when config is a function, pass the env from args to the config function
          options = await options(argv.env, argv);
        }
      }

      const isObject = (value: unknown): value is object =>
        typeof value === "object" && value !== null;

      if (!isObject(options) && !Array.isArray(options)) {
        this.logger.error(`Invalid configuration in '${configPath}'`);

        process.exit(2);
      }

      return {
        options: options as Configuration | MultiConfiguration,
        path: configPath,
      };
    };

    const config: ConfigurationsAndPaths = {
      options: {},
      path: new WeakMap(),
    };

    if (options.config && options.config.length > 0) {
      const loadedConfigs = await Promise.all(
        options.config.map((configPath: string) => loadConfigByPath(configPath, options.argv)),
      );

      if (loadedConfigs.length === 1) {
        config.options = loadedConfigs[0].options;

        if (this.isMultipleConfiguration(config.options)) {
          for (const item of config.options) {
            config.path.set(item, [loadedConfigs[0].path]);
          }
        } else {
          config.path.set(config.options, [loadedConfigs[0].path]);
        }
      } else {
        config.options = [];
        for (const loadedConfig of loadedConfigs) {
          for (const item of (Array.isArray(loadedConfig.options)
            ? loadedConfig.options
            : [loadedConfig.options]) as Configuration[]) {
            const knownPaths = config.path.get(item);

            if (knownPaths && item.extends) {
              // `extends` is resolved next to the file, so every file needs its own object
              const ownItem = { ...item, extends: item.extends };

              (config.options as Configuration[]).push(ownItem);
              config.path.set(ownItem, [loadedConfig.path]);
            } else {
              (config.options as Configuration[]).push(item);
              // The same object can be exported by several files, so keep every path
              config.path.set(item, [...(knownPaths || []), loadedConfig.path]);
            }
          }
        }
      }
    } else {
      const foundDefaultConfigFile = await this.#findDefaultConfigFile();

      if (foundDefaultConfigFile) {
        const loadedConfig = await loadConfigByPath(foundDefaultConfigFile, options.argv);

        config.options = loadedConfig.options;

        if (this.isMultipleConfiguration(config.options)) {
          for (const item of config.options) {
            config.path.set(item, [loadedConfig.path]);
          }
        } else {
          config.path.set(loadedConfig.options, [loadedConfig.path]);
        }
      }
    }

    // Options for the whole MultiCompiler, such as `parallelism`, are set on the
    // exported array itself, so carry them over whenever the array is rebuilt.
    const keepMultiCompilerOptions = <T extends Configuration[]>(
      source: Configuration | MultiConfiguration,
      target: T,
    ): T => {
      if (Array.isArray(source)) {
        for (const key of Object.keys(source)) {
          if (!/^\d+$/.test(key)) {
            (target as unknown as Record<string, unknown>)[key] = (
              source as unknown as Record<string, unknown>
            )[key];
          }
        }
      }

      return target;
    };

    if (options.configName) {
      const notFoundConfigNames: string[] = [];

      config.options = keepMultiCompilerOptions(
        config.options,
        options.configName.map((configName) => {
          let found;

          if (this.isMultipleConfiguration(config.options)) {
            found = config.options.find((options) => options.name === configName);
          } else {
            found = config.options.name === configName ? config.options : undefined;
          }

          if (!found) {
            notFoundConfigNames.push(configName);
          }

          return found;
        }) as Configuration[],
      );

      if (notFoundConfigNames.length > 0) {
        this.logger.error(
          notFoundConfigNames
            .map((configName) => `Configuration with the name "${configName}" was not found.`)
            .join(" "),
        );
        process.exit(2);
      }
    }

    const toExtendsPaths = (value: string | string[]): string[] =>
      typeof value === "string" ? [value] : value;
    // One file can be spelled in several ways, e.g. a relative path, an absolute path,
    // a `file:` URL or a symlink, so compare files instead of spellings
    const configIdentities = new Map<string, string>();
    const toConfigIdentity = (configPath: string): string => {
      let identity = configIdentities.get(configPath);

      if (typeof identity === "undefined") {
        const isFileURL = configPath.startsWith("file://");
        const url = isFileURL ? new URL(configPath) : undefined;
        const filePath = url ? fileURLToPath(url) : path.resolve(configPath);

        try {
          identity = fs.realpathSync(filePath);
        } catch {
          // Keep the resolved path, loading reports a missing file
          identity = filePath;
        }

        // `import()` loads a separate module for every query and fragment
        if (url) {
          identity += url.search + url.hash;
        }

        configIdentities.set(configPath, identity);
      }

      return identity;
    };

    const resolveConfigFile = (configPath: string): string | undefined => {
      try {
        // Also finds a file whose extension is omitted, as loading it does
        return require.resolve(configPath);
      } catch {
        return undefined;
      }
    };
    const ambiguousExtends = new Set<string>();
    // A relative `extends` is searched in the working directory, then next to the
    // configuration that declares it
    const resolveExtendsPath = (extendsPath: string, declaringPath?: string): string => {
      if (!declaringPath || extendsPath.startsWith("file://") || path.isAbsolute(extendsPath)) {
        return extendsPath;
      }

      const declaringRequest = declaringPath.startsWith("file://")
        ? fileURLToPath(declaringPath)
        : path.resolve(declaringPath);
      // A directory loads its index file
      const declaringFile = resolveConfigFile(declaringRequest) || declaringRequest;
      const siblingPath = path.resolve(path.dirname(declaringFile), extendsPath);
      const siblingFile = resolveConfigFile(siblingPath);

      // A configuration can't extend itself, so it isn't a candidate
      if (!siblingFile || toConfigIdentity(siblingFile) === toConfigIdentity(declaringFile)) {
        return extendsPath;
      }

      // TODO in the next major release: remove the lookup in the working directory with
      // the warning below, and always resolve from the configuration that declares `extends`
      const workingDirectoryFile = resolveConfigFile(path.resolve(extendsPath));

      if (!workingDirectoryFile) {
        // The extension of a data format selects its parser, even when it is a directory
        return DATA_FORMAT_LOADERS[path.extname(siblingPath).toLowerCase()]
          ? siblingPath
          : siblingFile;
      }

      if (toConfigIdentity(workingDirectoryFile) !== toConfigIdentity(siblingFile)) {
        const warning = `'extends: "${extendsPath}"' in '${declaringFile}' matches both '${workingDirectoryFile}' and '${siblingFile}'. The first one is used, the next major release will use the second one. Use an absolute path to choose one.`;

        if (!ambiguousExtends.has(warning)) {
          ambiguousExtends.add(warning);
          this.logger.warn(warning);
        }
      }

      return extendsPath;
    };

    // Loaded configurations are cached by Node.js and can be extended by other ones,
    // so they are never mutated here.
    const resolveExtends = async (
      config: Configuration,
      configPaths: ConfigurationsAndPaths["path"],
      extendsPaths: string[],
    ): Promise<Configuration> => {
      const knownPaths = configPaths.get(config);
      const prevPaths = knownPaths || [];
      // Every base, after the bases it extends itself, each one only once, so
      // a base shared by several configurations doesn't override any of them
      const bases: Configuration[] = [];
      const loadedPaths: string[] = [];
      const visited = new Set<string>();

      const collectBases = async (paths: string[], chain: string[]): Promise<void> => {
        const loadedConfigs = await Promise.all(
          paths.map((extendsPath) => loadConfigByPath(extendsPath, options.argv)),
        );

        for (const { options: loadedOptions, path: loadedPath } of loadedConfigs) {
          const identity = toConfigIdentity(loadedPath);

          if (chain.includes(identity)) {
            this.logger.error("Recursive configuration detected, exiting.");
            process.exit(2);
          }

          if (visited.has(identity)) {
            continue;
          }

          visited.add(identity);

          for (const item of (Array.isArray(loadedOptions)
            ? loadedOptions
            : [loadedOptions]) as Configuration[]) {
            const { extends: nestedExtends, ...base } = item;

            if (nestedExtends) {
              await collectBases(
                toExtendsPaths(nestedExtends).map((extendsPath) =>
                  resolveExtendsPath(extendsPath, loadedPath),
                ),
                [...chain, identity],
              );
            }

            bases.push(base);
          }

          loadedPaths.push(loadedPath);
        }
      };

      await collectBases(extendsPaths, prevPaths.map(toConfigIdentity));

      // Each `extends` is resolved here
      const { extends: _extends, ...ownOptions } = config;
      let resolvedConfig: Configuration = ownOptions;

      if (bases.length > 0) {
        const { merge } = await import("webpack-merge");

        resolvedConfig = merge(...(bases as [Configuration, ...Configuration[]]), ownOptions);
        delete resolvedConfig.extends;
      }

      if (knownPaths) {
        configPaths.set(resolvedConfig, [...knownPaths, ...loadedPaths]);
      }

      return resolvedConfig;
    };

    const resolveOwnExtends = (configuration: Configuration): Promise<Configuration> =>
      resolveExtends(
        configuration,
        config.path,
        toExtendsPaths(configuration.extends!).map((extendsPath) =>
          resolveExtendsPath(extendsPath, config.path.get(configuration)?.[0]),
        ),
      );

    // The `extends` param in CLI gets priority over extends in config file
    if (options.extends && options.extends.length > 0) {
      const extendsPaths = options.extends;

      if (this.isMultipleConfiguration(config.options)) {
        config.options = keepMultiCompilerOptions(
          config.options,
          await Promise.all(
            config.options.map((options) => resolveExtends(options, config.path, extendsPaths)),
          ),
        );
      } else {
        // load the config from the extends option
        config.options = await resolveExtends(config.options, config.path, extendsPaths);
      }
    }
    // if no extends option is passed, check if the config file has extends
    else if (
      this.isMultipleConfiguration(config.options) &&
      config.options.some((options) => options.extends)
    ) {
      config.options = keepMultiCompilerOptions(
        config.options,
        await Promise.all(
          config.options.map((options) => {
            if (options.extends) {
              return resolveOwnExtends(options);
            }
            return options;
          }),
        ),
      );
    } else if (!this.isMultipleConfiguration(config.options) && config.options.extends) {
      config.options = await resolveOwnExtends(config.options);
    }

    if (options.merge) {
      const { merge } = await import("webpack-merge");

      // we can only merge when there are multiple configurations
      // either by passing multiple configs by flags or passing a
      // single config exporting an array
      if (!this.isMultipleConfiguration(config.options) || config.options.length <= 1) {
        this.logger.error("At least two configurations are required for merge.");
        process.exit(2);
      }

      const mergedConfigPaths: string[] = [];

      config.options = config.options.reduce((accumulator: object, options) => {
        const configPath = config.path.get(options);
        const mergedOptions = merge(accumulator, options);

        if (configPath) {
          mergedConfigPaths.push(...configPath);
        }

        return mergedOptions;
      }, {});
      config.path.set(config.options, mergedConfigPaths);
    }

    if (options.analyze && !(await this.isPackageInstalled("webpack-bundle-analyzer"))) {
      await this.installPackage("webpack-bundle-analyzer", {
        preMessage: () => {
          this.logger.error(
            `It looks like ${this.colors.yellow("webpack-bundle-analyzer")} is not installed.`,
          );
        },
      });

      this.logger.success(
        `${this.colors.yellow("webpack-bundle-analyzer")} was installed successfully.`,
      );
    }

    if (typeof options.progress === "string" && options.progress !== "profile") {
      this.logger.error(
        `'${options.progress}' is an invalid value for the --progress option. Only 'profile' is allowed.`,
      );
      process.exit(2);
    }

    // Node's CJS interop nests the class under `.default.default`; Bun honors
    // `__esModule` and unwraps once already, leaving the class one level up.
    const cliPluginModule = (await import("./plugins/cli-plugin.js")).default;
    const CLIPlugin = cliPluginModule.default ?? cliPluginModule;

    // `getArguments()` already returns a name-keyed map of exactly the argument
    // metadata `processArguments` consumes, so use it directly (cached) instead
    // of rebuilding a `schemaToOptions` array and a lookup map on every run.
    // Computed lazily: a plain `webpack build` only has internal option keys, so
    // it skips the schema-to-arguments walk entirely.
    let builtInArgs: ReturnType<(typeof webpack)["cli"]["getArguments"]> | undefined;
    const internalBuildConfig = (configuration: Configuration) => {
      const originalWatchValue = configuration.watch;

      // Apply options
      const args: Record<string, WebpackArgument> = {};
      const values: ProcessedArguments = {};

      for (const name of Object.keys(options)) {
        if (INTERNAL_OPTION_KEYS.has(name)) continue;

        const kebabName = this.toKebabCase(name);
        const arg = (builtInArgs ??= this.#getArguments(options.webpack, undefined))[kebabName];

        if (arg) {
          args[name] = arg;
          // We really don't know what the value is
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          values[name] = options[name as keyof Options] as any;
        }
      }

      if (Object.keys(values).length > 0) {
        this.#processArguments(options.webpack, args, configuration, values);
      }

      // Output warnings
      if (!Object.isExtensible(configuration)) {
        return;
      }

      if (
        options.isWatchingLikeCommand &&
        options.argv?.env &&
        (typeof originalWatchValue !== "undefined" || typeof options.argv?.watch !== "undefined")
      ) {
        this.logger.warn(
          `No need to use the '${
            options.argv.env.WEBPACK_WATCH ? "watch" : "serve"
          }' command together with '{ watch: true | false }' or '--watch'/'--no-watch' configuration, it does not make sense.`,
        );

        if (options.argv.env.WEBPACK_SERVE) {
          configuration.watch = false;
        }
      }

      const isFileSystemCacheOptions = (
        config: Configuration,
      ): config is Configuration & { cache: FileCacheOptions } =>
        typeof config.cache !== "undefined" &&
        typeof config.cache !== "boolean" &&
        config.cache.type === "filesystem";

      // Setup default cache options, options can be shared by configurations, e.g. by
      // extending the same one, so they are replaced instead of being mutated
      if (isFileSystemCacheOptions(configuration) && Object.isExtensible(configuration.cache)) {
        const configPath = config.path.get(configuration);

        if (configPath) {
          const { cache }: { cache: FileCacheOptions } = configuration;
          const { buildDependencies } = cache;

          configuration.cache = {
            ...cache,
            buildDependencies: {
              ...buildDependencies,
              defaultConfig: [
                ...(buildDependencies?.defaultConfig || []),
                // TODO fix `file:` support on webpack side and remove it in the next major release
                ...(Array.isArray(configPath) ? configPath : [configPath]).map((configPath) =>
                  configPath.startsWith("file://")
                    ? fileURLToPath(configPath)
                    : path.resolve(configPath),
                ),
              ],
            },
          };
        }
      }

      // Respect `process.env.NODE_ENV`
      if (
        !configuration.mode &&
        process.env?.NODE_ENV &&
        (process.env.NODE_ENV === "development" ||
          process.env.NODE_ENV === "production" ||
          process.env.NODE_ENV === "none")
      ) {
        configuration.mode = process.env.NODE_ENV;
      }

      this.#setupStats(configuration);

      // Apply CLI plugin, `plugins` can be shared by configurations, so they are replaced
      if (!configuration.plugins || Object.isExtensible(configuration.plugins)) {
        configuration.plugins = [
          new CLIPlugin({
            configPath: config.path.get(configuration),
            helpfulOutput: !options.json,
            progress: options.progress,
            analyze: options.analyze,
            isMultiCompiler: this.isMultipleConfiguration(config.options),
          }),
          ...(configuration.plugins || []),
        ];
      }
    };

    if (this.isMultipleConfiguration(config.options)) {
      for (const item of config.options) {
        internalBuildConfig(item);
      }
    } else {
      internalBuildConfig(config.options);
    }

    return config;
  }

  #setupStats(configuration: Configuration): void {
    if (typeof configuration.stats === "undefined") {
      configuration.stats = { preset: "normal" };
    } else if (typeof configuration.stats === "boolean") {
      configuration.stats = { preset: configuration.stats ? "normal" : "none" };
    } else if (typeof configuration.stats === "string") {
      configuration.stats = { preset: configuration.stats };
    }

    let colors;

    // From arguments
    if (typeof this.#isColorSupportChanged !== "undefined") {
      colors = Boolean(this.#isColorSupportChanged);
    }
    // From stats
    else if (typeof configuration.stats.colors !== "undefined") {
      colors = configuration.stats.colors;
    }
    // Default
    else {
      colors = Boolean(this.colors.isColorSupported);
    }

    if (Object.isExtensible(configuration.stats)) {
      configuration.stats.colors = colors;
    }
  }

  async createCompiler(
    options: Options,
    callback?: WebpackCallback,
    configure?: ConfigureCompiler,
    prepare?: PrepareCompiler,
  ): Promise<Compiler | MultiCompiler> {
    const { webpack } = options;

    if (typeof options.configNodeEnv === "string") {
      process.env.NODE_ENV = options.configNodeEnv;
    }

    const config = await this.loadConfig(options);

    const multiCompilerPlugins = (await configure?.(config.options)) || [];
    const [major, minor] = webpack.version.split(".").map(Number);
    // TODO in the next major release, require `webpack@^5.112.0` and remove it
    const isMultiCompilerPluginsSupported = major > 5 || minor >= 112;

    let compiler: Compiler | MultiCompiler;

    const webpackCallback = callback
      ? (error: Error | null, stats: Stats | MultiStats | undefined) => {
          if (error && this.isValidationError(error)) {
            this.logger.error(error.message);
            process.exit(2);
          }

          (callback as (error: Error | null, stats?: Stats | MultiStats) => void)(error, stats);
        }
      : undefined;

    const exitWithError: (error: unknown) => never = (error) => {
      this.logger.error(this.isValidationError(error) ? error.message : error);

      return process.exit(2);
    };
    const isMultiConfiguration = this.isMultipleConfiguration(config.options);
    // TODO in the next major release, remove it, older versions of webpack don't apply
    // `plugins` of multi configurations, so apply them before the compilation starts
    const legacyMultiCompilerPlugins =
      isMultiConfiguration && !isMultiCompilerPluginsSupported
        ? [
            ...(((config.options as MultiConfiguration).plugins || []) as MultiCompilerPlugin[]),
            ...multiCompilerPlugins,
          ]
        : [];
    // Create the compiler without starting the compilation, so the compiler can be prepared
    const deferStart = Boolean(prepare) || legacyMultiCompilerPlugins.length > 0;
    const configurations: readonly Configuration[] = isMultiConfiguration
      ? (config.options as MultiConfiguration)
      : [config.options as Configuration];

    try {
      if (isMultiConfiguration && isMultiCompilerPluginsSupported) {
        (config.options as MultiConfiguration).plugins = [
          ...((config.options as MultiConfiguration).plugins || []),
          ...multiCompilerPlugins,
        ];
      }

      // One signature for both configuration shapes instead of `webpack()` overloads
      const createWebpackCompiler = webpack as unknown as (
        options: Configuration | MultiConfiguration,
        callback?: typeof webpackCallback,
      ) => Compiler | MultiCompiler;

      if (deferStart) {
        // Without a callback, `webpack()` only warns that it doesn't start watching, the CLI
        // starts it itself. Plugins still see the `watch` option as it is configured.
        const { noDeprecation } = process;

        process.noDeprecation = true;

        try {
          compiler = createWebpackCompiler(config.options);
        } finally {
          process.noDeprecation = noDeprecation;
        }
      } else {
        compiler = createWebpackCompiler(config.options, webpackCallback);
      }
    } catch (error) {
      exitWithError(error);
    }

    if (deferStart) {
      for (const plugin of legacyMultiCompilerPlugins as unknown[]) {
        if (typeof plugin === "function") {
          (plugin as (this: MultiCompiler, compiler: MultiCompiler) => void).call(
            compiler as MultiCompiler,
            compiler as MultiCompiler,
          );
        } else if (plugin) {
          (plugin as MultiCompilerPlugin).apply(compiler as MultiCompiler);
        }
      }

      try {
        await prepare?.(compiler);
      } catch (error) {
        exitWithError(error);
      }

      if (webpackCallback) {
        if (configurations.some((options) => options.watch)) {
          if (this.isMultipleCompiler(compiler)) {
            compiler.watch(
              configurations.map((options) => options.watchOptions || {}),
              webpackCallback,
            );
          } else {
            compiler.watch(configurations[0].watchOptions || {}, webpackCallback);
          }
        } else {
          const runCompiler = compiler;

          runCompiler.run((error, stats) => {
            runCompiler.close((closeError) => {
              webpackCallback(error || closeError || null, stats);
            });
          });
        }
      }
    }

    return compiler;
  }

  #needWatchStdin(compiler: Compiler | MultiCompiler): boolean {
    if (this.isMultipleCompiler(compiler)) {
      return Boolean(
        compiler.compilers.some((compiler: Compiler) => compiler.options.watchOptions?.stdin),
      );
    }

    return Boolean(compiler.options.watchOptions?.stdin);
  }

  #setupGracefulShutdown(compiler: Compiler | MultiCompiler, preserveExitCode = false): void {
    let needForceShutdown = false;

    for (const signal of EXIT_SIGNALS) {
      // eslint-disable-next-line @typescript-eslint/no-loop-func
      const listener = () => {
        if (needForceShutdown) {
          process.exit(preserveExitCode ? process.exitCode : 0);
        }

        // Keep fast shutdowns silent.
        const timeout = setTimeout(() => {
          this.logger.info(
            "Gracefully shutting down. To force exit, press ^C again. Please wait...",
          );
        }, 2000);

        needForceShutdown = true;

        compiler.close(() => {
          clearTimeout(timeout);
          process.exit(preserveExitCode ? process.exitCode : 0);
        });
      };

      process.on(signal, listener);
    }
  }

  #isMultiStats(stats: Stats | MultiStats): stats is MultiStats {
    return "stats" in stats;
  }

  async #createWebpackCallback(options: Options): Promise<WebpackCallback> {
    let stringifyChunked: typeof stringifyChunkedType;
    let Readable: typeof ReadableType;

    if (options.json) {
      ({ stringifyChunked } = await import("@discoveryjs/json-ext"));
      ({ Readable } = await import("node:stream"));
    }

    // Whether the failure exit code comes from a previous build, so a successful rebuild resets it
    let isFailedBuild = false;

    return (error, stats): void => {
      if (error) {
        this.logger.error(error);
        process.exit(2);
      }

      if (stats && (stats.hasErrors() || (options.failOnWarnings && stats.hasWarnings()))) {
        process.exitCode = 1;
        isFailedBuild = true;
      } else if (stats && isFailedBuild) {
        process.exitCode = undefined;
        isFailedBuild = false;
      }

      if (!stats) {
        return;
      }

      const statsOptions = this.#isMultiStats(stats)
        ? {
            children: stats.stats.map((stats) => stats.compilation.compiler.options.stats),
          }
        : stats.compilation.compiler.options.stats;

      if (options.json) {
        const handleWriteError = (error: Error) => {
          this.logger.error(error);
          process.exit(2);
        };

        if (options.json === true) {
          Readable.from(stringifyChunked(stats.toJson(statsOptions as StatsOptions)))
            .on("error", handleWriteError)
            .pipe(process.stdout)
            .on("error", handleWriteError)
            .on("close", () => process.stdout.write("\n"));
        } else {
          Readable.from(stringifyChunked(stats.toJson(statsOptions as StatsOptions)))
            .on("error", handleWriteError)
            .pipe(fs.createWriteStream(options.json))
            .on("error", handleWriteError)
            // Use stderr to logging
            .on("close", () => {
              process.stderr.write(
                `[webpack-cli] ${this.colors.green(
                  `stats are successfully stored as json to ${options.json}`,
                )}\n`,
              );
            });
        }
      } else {
        const printedStats = stats.toString(statsOptions);

        // Avoid extra empty line when `stats: 'none'`
        if (printedStats) {
          this.logger.raw(printedStats);
        }
      }
    };
  }

  async runWebpack(options: Options, isWatchCommand: boolean): Promise<void> {
    const callback = await this.#createWebpackCallback(options);

    const env =
      isWatchCommand || options.watch
        ? { WEBPACK_WATCH: true, ...options.env }
        : { WEBPACK_BUNDLE: true, WEBPACK_BUILD: true, ...options.env };

    options.argv = { ...options, env };

    if (isWatchCommand) {
      options.watch = true;
      options.isWatchingLikeCommand = true;
    }

    const compiler = await this.createCompiler(options, callback);

    if (!compiler) {
      return;
    }

    const needGracefulShutdown = (compiler: Compiler | MultiCompiler): boolean =>
      Boolean(
        this.isMultipleCompiler(compiler)
          ? compiler.compilers.some(
              (compiler) =>
                compiler.options.watch ||
                (compiler.options.cache && compiler.options.cache.type === "filesystem"),
            )
          : compiler.options.watch ||
              (compiler.options.cache && compiler.options.cache.type === "filesystem"),
      );

    if (needGracefulShutdown(compiler)) {
      // Failed builds keep their exit code when the process is stopped
      this.#setupGracefulShutdown(compiler, true);

      if (this.#needWatchStdin(compiler)) {
        process.stdin.on("end", () => {
          compiler.close(() => {
            process.exit();
          });
        });
        process.stdin.resume();
      }
    }
  }
}

export default WebpackCLI;
