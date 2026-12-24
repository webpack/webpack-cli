// TODO in the next major release: support only Node.js 22 LTS and newer, set `engines.node` here
// and in the TypeScript templates to `>=22.18.0` (the first version of Node.js 22 which loads
// `webpack.config.ts` without a loader), and remove `utils/ts-loader-packages.ts` and
// `utils/typescript-config-packages.ts`

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import select from "@inquirer/select";
import { Command } from "commander";
import nodePlop, { type PlopGenerator } from "node-plop";

import { type Answers, type InitOptions, type LoaderOptions, type PluginOptions } from "./types.js";
import { logger, onFailureHandler, onSuccessHandler } from "./utils/logger.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const program = new Command();

const plop = await nodePlop(resolve(__dirname, "./plopfile.js"));

const baseAnswers: Answers = {
  projectPath: process.cwd(),
  langType: "none",
  devServer: true,
  workboxWebpackPlugin: true,
  cssTool: "none",
  tsCompiler: "built-in",
  packageManager: "npm",
};
const initValues: Record<string, Answers> = {
  default: {
    ...baseAnswers,
  },
  react: {
    ...baseAnswers,
    langType: "ES6",
    useReactState: true,
  },
  vue: {
    ...baseAnswers,
    langType: "ES6",
    useVueStore: true,
  },
  svelte: {
    ...baseAnswers,
    langType: "ES6",
  },
};

const initGenerators: Record<string, PlopGenerator> = {
  default: plop.getGenerator("init-default"),
  react: plop.getGenerator("init-react"),
  vue: plop.getGenerator("init-vue"),
  svelte: plop.getGenerator("init-svelte"),
};
const loaderGenerators: Record<string, PlopGenerator> = {
  default: plop.getGenerator("loader-default"),
};

const pluginGenerators: Record<string, PlopGenerator> = {
  default: plop.getGenerator("plugin-default"),
};

program
  .usage("[command] [options]")
  .helpOption("-h, --help", "Display help for command")
  .description("A CLI tool to generate a Webpack project");

program
  .command("init", { isDefault: true })
  .aliases(["i", "n", "c", "create", "new"])
  .description("Initialize a new Webpack project")
  .argument("[projectPath]", "Path to create the project")
  .option("-f, --force", "Skip the prompt and use the default values", false)
  .option("-t --template <template>", "Template to be used for scaffolding", "default")
  .action(async (projectPath, opts: InitOptions) => {
    const { force } = opts;
    let templateOption = opts.template;
    let generator = initGenerators[templateOption];

    if (generator === undefined) {
      logger.warn(`${templateOption} is not a valid template, please select one from below`);
      const template = await select<string>({
        message: "Select a valid template from below: (Use arrow keys)",
        choices: Object.keys(initGenerators).map((key) => ({
          name: key,
          value: key.toLowerCase(),
        })),
      });
      templateOption = template;
      generator = initGenerators[templateOption];
    }

    projectPath = projectPath
      ? resolve(process.cwd(), projectPath)
      : initValues[templateOption].projectPath;

    try {
      if (force) {
        logger.warn("Skipping the prompt and using the default values");

        logger.info("Initializing a new Webpack project");
        await generator.runActions(
          {
            ...initValues[templateOption],
            projectPath,
            force,
          },
          {
            onSuccess: onSuccessHandler,
            onFailure: onFailureHandler,
          },
        );
      } else {
        const answers = { projectPath, ...(await generator.runPrompts()) };

        logger.info("Initializing a new Webpack project");
        await generator.runActions(answers, {
          onSuccess: onSuccessHandler,
          onFailure: onFailureHandler,
        });
      }
      logger.success("Project has been initialised with webpack!");
    } catch (error) {
      logger.error(`Failed to initialize the project with webpack!\n ${error}`);
      process.exit(2);
    }
  });

program
  .command("loader")
  .aliases(["l", "ld"])
  .description("Initialize a new loader template.")
  .argument("[projectPath]", "Path to create the project")
  .option("-t --template <template>", "Template to be used for scaffolding", "default")
  .action(async (projectPath, opts: LoaderOptions) => {
    let templateOption = opts.template;
    let generator = loaderGenerators[templateOption];

    if (generator === undefined) {
      logger.warn(`${templateOption} is not a valid template, please select one from below`);
      const template = await select<string>({
        message: "Select a valid template from below: (Use arrow keys)",
        choices: Object.keys(loaderGenerators).map((key) => ({
          name: key,
          value: key.toLowerCase(),
        })),
      });
      templateOption = template;
      generator = loaderGenerators[template];
    }

    projectPath = projectPath
      ? resolve(process.cwd(), projectPath)
      : initValues[templateOption].projectPath;

    try {
      const answers = { projectPath, ...(await generator.runPrompts()) };

      await generator.runActions(answers, {
        onSuccess: onSuccessHandler,
        onFailure: onFailureHandler,
      });
      logger.success("Loader template has been successfully scaffolded.");
    } catch (error) {
      logger.error(`Failed to initialize the loader template!\n ${error}`);
      process.exit(2);
    }
  });

program
  .command("plugin")
  .aliases(["p", "pl"])
  .description("Initialize a new plugin template.")
  .argument("[projectPath]", "Path to create the project")
  .option("-t --template <template>", "Template to be used for scaffolding", "default")
  .action(async (projectPath, opts: PluginOptions) => {
    let templateOption = opts.template;
    let generator = pluginGenerators[templateOption];

    if (generator === undefined) {
      logger.warn(`${templateOption} is not a valid template, please select one from below`);
      const template = await select<string>({
        message: "Select a valid template from below: (Use arrow keys)",
        choices: Object.keys(pluginGenerators).map((key) => ({
          name: key,
          value: key.toLowerCase(),
        })),
      });
      templateOption = template;
      generator = pluginGenerators[template];
    }

    projectPath = projectPath
      ? resolve(process.cwd(), projectPath)
      : initValues[templateOption].projectPath;

    try {
      const answers = { projectPath, ...(await generator.runPrompts()) };

      await generator.runActions(answers, {
        onSuccess: onSuccessHandler,
        onFailure: onFailureHandler,
      });
      logger.success("Plugin template has been successfully scaffolded.");
    } catch (error) {
      logger.error(`Failed to initialize the plugin template!\n ${error}`);
      process.exit(2);
    }
  });

program.parse();
