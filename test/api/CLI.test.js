import { beforeEach, describe, it } from "node:test";
import { stripVTControlCharacters } from "node:util";
import webpack from "webpack";
import CLI from "../../packages/webpack-cli/lib/webpack-cli.mjs";

describe("CLI API", () => {
  let cli;

  beforeEach((t) => {
    t.mock.method(console, "error", () => {});

    cli = new CLI();
  });

  describe("makeCommand", () => {
    it("should make command", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [],
        action: (options) => {
          t.assert.deepStrictEqual(options, {});
        },
      });

      command.parseAsync([], { from: "user" });
    });

    it("should not make the same command twice", async (t) => {
      cli.program.commands = [];

      const options = { rawName: "command", name: "command", action: () => {} };

      t.assert.strictEqual(await cli.makeCommand(options), await cli.makeCommand(options));
    });

    it("should install missing dependencies of a command", async (t) => {
      cli.program.commands = [];

      const installPackage = t.mock.method(cli, "installPackage", async (name, { preMessage }) => {
        preMessage();

        return name;
      });
      const error = t.mock.method(cli.logger, "error", () => {});

      await cli.makeCommand({
        rawName: "command",
        name: "command",
        dependencies: ["missing-dependency"],
        action: () => {},
      });

      t.assert.strictEqual(installPackage.mock.calls[0].arguments[0], "missing-dependency");
      t.assert.strictEqual(
        stripVTControlCharacters(error.mock.calls[0].arguments[0]),
        "For using 'command' command you need to install: 'missing-dependency' package.",
      );
    });

    it("should not ask for options of a command with missing dependencies in help", async (t) => {
      const options = t.mock.fn(() => []);

      cli.program.commands = [];
      // All instances share the program
      cli.program.forHelp = true;
      t.after(() => {
        cli.program.forHelp = undefined;
      });

      const command = await cli.makeCommand({
        rawName: "command",
        name: "command",
        description: "Description.",
        dependencies: ["missing-dependency"],
        options,
        action: () => {},
      });

      t.assert.strictEqual(options.mock.callCount(), 0);
      t.assert.strictEqual(
        command.description(),
        "Description. To see all available options you need to install 'missing-dependency'.",
      );
    });

    it("should make command with Boolean option by default", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean",
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { boolean: true });
        },
      });

      command.parseAsync(["--boolean"], { from: "user" });
    });

    it("should make command with Boolean option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean",
            type: Boolean,
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { boolean: true });
        },
      });

      command.parseAsync(["--boolean"], { from: "user" });
    });

    it("should make command with Boolean option and negative value", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean",
            type: Boolean,
            description: "description",
            negative: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { boolean: false });
        },
      });

      command.parseAsync(["--no-boolean"], { from: "user" });
    });

    it("should make command with configs boolean option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "configs-boolean",
            configs: [
              {
                type: "boolean",
              },
            ],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { configsBoolean: false });
        },
      });

      command.parseAsync(["--no-configs-boolean"], { from: "user" });
    });

    it("should make command with configs number option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "configs-number",
            configs: [
              {
                type: "number",
              },
            ],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { configsNumber: 42 });
        },
      });

      command.parseAsync(["--configs-number", "42"], { from: "user" });
    });

    it("should make command with configs string option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "configs-string",
            configs: [
              {
                type: "string",
              },
            ],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { configsString: "foo" });
        },
      });

      command.parseAsync(["--configs-string", "foo"], { from: "user" });
    });

    it("should make command with configs path option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "configs-path",
            configs: [
              {
                type: "path",
              },
            ],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { configsPath: "/root/foo" });
        },
      });

      command.parseAsync(["--configs-path", "/root/foo"], {
        from: "user",
      });
    });

    it("should make command with configs RegExp option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "configs-regexp",
            configs: [
              {
                type: "RegExp",
              },
            ],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { configsRegexp: "\\w+" });
        },
      });

      command.parseAsync(["--configs-regexp", "\\w+"], { from: "user" });
    });

    it("should make command with configs enum/string option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "enum-string",
            configs: [
              {
                type: "enum",
                values: ["foo"],
              },
            ],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { enumString: "foo" });
        },
      });

      command.parseAsync(["--enum-string", "foo"], { from: "user" });
    });

    it("should make command with configs enum/number option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "enum-number",
            configs: [
              {
                type: "enum",
                values: [42],
              },
            ],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { enumNumber: 42 });
        },
      });

      command.parseAsync(["--enum-number", "42"], { from: "user" });
    });

    it("should make command with configs enum/boolean option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "enum-boolean",
            configs: [
              {
                type: "boolean",
                values: [false],
              },
            ],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { enumBoolean: false });
        },
      });

      command.parseAsync(["--no-enum-boolean"], { from: "user" });
    });

    it("should make command with Boolean option and negative value #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean",
            type: Boolean,
            description: "description",
            negative: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { boolean: false });
        },
      });

      command.parseAsync(["--boolean", "--no-boolean"], { from: "user" });
    });

    it("should make command with Boolean option and negative value #3", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean",
            type: Boolean,
            description: "description",
            negative: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { boolean: true });
        },
      });

      command.parseAsync(["--no-boolean", "--boolean"], { from: "user" });
    });

    it("should make command with Boolean option with default value", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean",
            type: Boolean,
            description: "description",
            defaultValue: false,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { boolean: false });
        },
      });

      command.parseAsync([], { from: "user" });
    });

    it("should make command with String option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "string",
            type: String,
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { string: "bar" });
        },
      });

      command.parseAsync(["--string", "bar"], { from: "user" });
    });

    it("should make command with String option with alias", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "string",
            alias: "s",
            type: String,
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { string: "foo" });
        },
      });

      command.parseAsync(["-s", "foo"], { from: "user" });
    });

    it("should make command with String option with default value", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "string",
            type: String,
            description: "description",
            defaultValue: "default-value",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { string: "default-value" });
        },
      });

      command.parseAsync([], { from: "user" });
    });

    it("should make command with String option with default value #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "string",
            type: String,
            description: "description",
            defaultValue: "default-value",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { string: "foo" });
        },
      });

      command.parseAsync(["--string", "foo"], { from: "user" });
    });

    it('should make command with String option using "=" syntax', async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "string",
            type: String,
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { string: "bar" });
        },
      });

      command.parseAsync(["--string=bar"], { from: "user" });
    });

    it("should make command with multiple String option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "string",
            multiple: true,
            type: String,
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { string: ["foo", "bar"] });
        },
      });

      command.parseAsync(["--string", "foo", "bar"], { from: "user" });
    });

    it("should make command with multiple String option with default value", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "string",
            multiple: true,
            type: String,
            description: "description",
            defaultValue: "string",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { string: "string" });
        },
      });

      command.parseAsync([], { from: "user" });
    });

    it("should make command with multiple String option with default value #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "string",
            multiple: true,
            type: String,
            description: "description",
            defaultValue: "string",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { string: ["foo", "bar"] });
        },
      });

      command.parseAsync(["--string", "foo", "--string", "bar"], {
        from: "user",
      });
    });

    it("should make command with multiple String option #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "string",
            multiple: true,
            type: String,
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { string: ["foo", "bar"] });
        },
      });

      command.parseAsync(["--string", "foo", "--string", "bar"], {
        from: "user",
      });
    });

    it("should make command with Number option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "number",
            type: Number,
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { number: 12 });
        },
      });

      command.parseAsync(["--number", "12"], { from: "user" });
    });

    it("should make command with Number option with default value", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "number",
            type: Number,
            description: "description",
            defaultValue: 20,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { number: 20 });
        },
      });

      command.parseAsync([], { from: "user" });
    });

    it("should make command with multiple Number option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "number",
            multiple: true,
            type: Number,
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { number: [1, 2] });
        },
      });

      command.parseAsync(["--number", "1", "--number", "2"], {
        from: "user",
      });
    });

    it("should make command with multiple Number option and default value", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "number",
            multiple: true,
            type: Number,
            description: "description",
            defaultValue: 50,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { number: [1, 2] });
        },
      });

      command.parseAsync(["--number", "1", "--number", "2"], {
        from: "user",
      });
    });

    it("should make command with multiple Number option and default value #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "number",
            multiple: true,
            type: Number,
            description: "description",
            defaultValue: 50,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { number: 50 });
        },
      });

      command.parseAsync([], { from: "user" });
    });

    it("should make command with custom function type", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "custom",
            type: () => "function",
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { custom: "function" });
        },
      });

      command.parseAsync(["--custom", "value"], { from: "user" });
    });

    it("should make command with custom function type and default value", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "custom",
            type: () => "function",
            description: "description",
            defaultValue: "default",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { custom: "default" });
        },
      });

      command.parseAsync([], { from: "user" });
    });

    it("should make command with multiple custom function type", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "custom",
            type: (value, previous = []) => [...previous, value],
            description: "description",
            multiple: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { custom: ["value", "other"] });
        },
      });

      command.parseAsync(["--custom", "value", "--custom", "other"], {
        from: "user",
      });
    });

    it("should make command with multiple custom function type and default value", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "custom",
            type: (value, previous = []) => [...previous, value],
            description: "description",
            multiple: true,
            defaultValue: 50,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { custom: 50 });
        },
      });

      command.parseAsync([], { from: "user" });
    });

    it("should make command with multiple custom function type and default value #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      let skipDefault = true;

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "custom",
            type: (value, previous = []) => {
              if (skipDefault) {
                previous = [];
                skipDefault = false;
              }

              return [...[previous].flat(), value];
            },
            description: "description",
            multiple: true,
            defaultValue: 50,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { custom: ["foo"] });
        },
      });

      command.parseAsync(["--custom", "foo"], { from: "user" });
    });

    it("should make command with Boolean and String option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-string",
            type: [Boolean, String],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { booleanAndString: true });
        },
      });

      command.parseAsync(["--boolean-and-string"], { from: "user" });
    });

    it("should make command with Boolean and String option #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-string",
            type: [Boolean, String],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { booleanAndString: "value" });
        },
      });

      command.parseAsync(["--boolean-and-string", "value"], {
        from: "user",
      });
    });

    it("should make command with multiple Boolean and String option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-string",
            type: [Boolean, String],
            description: "description",
            multiple: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { booleanAndString: true });
        },
      });

      command.parseAsync(["--boolean-and-string"], { from: "user" });
    });

    it("should make command with multiple Boolean and String option #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-string",
            type: [Boolean, String],
            description: "description",
            multiple: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndString: ["bar", "baz"],
          });
        },
      });

      command.parseAsync(["--boolean-and-string", "bar", "--boolean-and-string", "baz"], {
        from: "user",
      });
    });

    it("should make command with Boolean and String option and negative", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-string",
            type: [Boolean, String],
            description: "description",
            negative: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { booleanAndString: true });
        },
      });

      command.parseAsync(["--boolean-and-string"], { from: "user" });
    });

    it("should make command with Boolean and String option and negative #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-string",
            type: [Boolean, String],
            description: "description",
            negative: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { booleanAndString: "foo" });
        },
      });

      command.parseAsync(["--boolean-and-string", "foo"], {
        from: "user",
      });
    });

    it("should make command with Boolean and String option and negative #3", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-string",
            type: [Boolean, String],
            description: "description",
            negative: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { booleanAndString: false });
        },
      });

      command.parseAsync(["--no-boolean-and-string"], { from: "user" });
    });

    it("should make command with Boolean and Number option", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number",
            type: [Boolean, Number],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { booleanAndNumber: true });
        },
      });

      command.parseAsync(["--boolean-and-number"], { from: "user" });
    });

    it("should make command with Boolean and Number option #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number",
            type: [Boolean, Number],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { booleanAndNumber: 12 });
        },
      });

      command.parseAsync(["--boolean-and-number", "12"], {
        from: "user",
      });
    });

    it("should make command with array Boolean type", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean",
            type: [Boolean],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { boolean: true });
        },
      });

      command.parseAsync(["--boolean"], { from: "user" });
    });

    it("should make command with Boolean and Number and String type", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: true,
          });
        },
      });

      command.parseAsync(["--boolean-and-number-and-string"], {
        from: "user",
      });
    });

    it("should make command with Boolean and Number and String type #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { booleanAndNumberAndString: 12 });
        },
      });

      command.parseAsync(["--boolean-and-number-and-string", "12"], {
        from: "user",
      });
    });

    it("should make command with Boolean and Number and String type #3", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: "bar",
          });
        },
      });

      command.parseAsync(["--boolean-and-number-and-string", "bar"], {
        from: "user",
      });
    });

    it("should make command with Boolean and Number and String type and default value", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            defaultValue: "default",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: "default",
          });
        },
      });

      command.parseAsync([], { from: "user" });
    });

    it("should make command with Boolean and Number and String type and default value #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            defaultValue: "default",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: "foo",
          });
        },
      });

      command.parseAsync(["--boolean-and-number-and-string", "foo"], {
        from: "user",
      });
    });

    it("should make command with Boolean and Number and String type and default value #3", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            defaultValue: "default",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { booleanAndNumberAndString: 12 });
        },
      });

      command.parseAsync(["--boolean-and-number-and-string", "12"], {
        from: "user",
      });
    });

    it("should make command with Boolean and Number and String type and default value #4", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            defaultValue: "default",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: true,
          });
        },
      });

      command.parseAsync(["--boolean-and-number-and-string"], {
        from: "user",
      });
    });

    it("should make command with multiple Boolean and Number and String type", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            multiple: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: true,
          });
        },
      });

      command.parseAsync(["--boolean-and-number-and-string"], {
        from: "user",
      });
    });

    it("should make command with multiple Boolean and Number and String type #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            multiple: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: ["foo"],
          });
        },
      });

      command.parseAsync(["--boolean-and-number-and-string", "foo"], {
        from: "user",
      });
    });

    it("should make command with multiple Boolean and Number and String type #3", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            multiple: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: [12],
          });
        },
      });

      command.parseAsync(["--boolean-and-number-and-string", "12"], {
        from: "user",
      });
    });

    it("should make command with multiple Boolean and Number and String type #4", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            multiple: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: ["foo", "bar"],
          });
        },
      });

      command.parseAsync(
        ["--boolean-and-number-and-string", "foo", "--boolean-and-number-and-string", "bar"],
        { from: "user" },
      );
    });

    it("should make command with multiple Boolean and Number and String type #5", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            multiple: true,
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: ["foo", 12],
          });
        },
      });

      command.parseAsync(
        ["--boolean-and-number-and-string", "foo", "--boolean-and-number-and-string", "12"],
        { from: "user" },
      );
    });

    it("should make command with multiple Boolean and Number and String and default value", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            multiple: true,
            defaultValue: "default",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: "default",
          });
        },
      });

      command.parseAsync([], { from: "user" });
    });

    it("should make command with multiple Boolean and Number and String and default value #2", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            multiple: true,
            defaultValue: "default",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: ["foo"],
          });
        },
      });

      command.parseAsync(["--boolean-and-number-and-string", "foo"], {
        from: "user",
      });
    });

    it("should make command with multiple Boolean and Number and String and default value #3", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            multiple: true,
            defaultValue: "default",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: [12],
          });
        },
      });

      command.parseAsync(["--boolean-and-number-and-string", "12"], {
        from: "user",
      });
    });

    it("should make command with multiple Boolean and Number and String and default value #4", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean-and-number-and-string",
            type: [Boolean, Number, String],
            description: "description",
            multiple: true,
            defaultValue: "default",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, {
            booleanAndNumberAndString: ["foo", 12],
          });
        },
      });

      command.parseAsync(
        ["--boolean-and-number-and-string", "foo", "--boolean-and-number-and-string", "12"],
        { from: "user" },
      );
    });

    it("should make command with array of unknown types", async (t) => {
      t.plan(1);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "unknown",
            type: [Boolean, Symbol],
            description: "description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { unknown: "foo" });
        },
      });

      command.parseAsync(["--unknown", "foo"], { from: "user" });
    });

    it("should make command with Boolean option and use description", async (t) => {
      t.plan(2);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean",
            type: Boolean,
            description: "Description",
            negatedDescription: "Negated description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { boolean: true });
        },
      });

      command.parseAsync(["--boolean"], { from: "user" });

      t.assert.ok(command.helpInformation().includes("--boolean   Description"));
    });

    it("should make command with Boolean option and negative value and use negatedDescription", async (t) => {
      t.plan(2);

      cli.program.commands = [];

      const command = await cli.makeCommand({
        name: "command",
        options: [
          {
            name: "boolean",
            type: Boolean,
            description: "description",
            negative: true,
            negatedDescription: "Negated description",
          },
        ],
        action: (options) => {
          t.assert.deepStrictEqual(options, { boolean: false });
        },
      });

      command.parseAsync(["--no-boolean"], { from: "user" });

      t.assert.ok(command.helpInformation().includes("--no-boolean  Negated description"));
    });
  });

  describe("schemaToOptions", () => {
    // Add a new option of webpack to `DOCUMENTATION_PAGES` when it fails
    it("should know the documentation page of every option of webpack", (t) => {
      const unknown = cli
        .schemaToOptions(webpack)
        .filter(({ documentation }) => documentation === "configuration/")
        .map(({ name }) => name);

      t.assert.deepStrictEqual(unknown, []);
    });
  });

  describe("custom help output", () => {
    let consoleSpy;
    let exitSpy;

    beforeEach((t) => {
      consoleSpy = t.mock.method(globalThis.console, "log");
      exitSpy = t.mock.method(process, "exit", () => {});
    });

    it("should display help information", async (t) => {
      try {
        await cli.run(["help", "--mode"], { from: "user" });
      } catch {
        // Nothing for tests
      }

      t.assert.deepStrictEqual(exitSpy.mock.calls[0].arguments, [0]);
      t.assert.snapshot(consoleSpy.mock.calls.map((call) => call.arguments));
    });
  });
});
