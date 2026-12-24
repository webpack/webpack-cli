import { normalize, relative } from "node:path";
import { styleText } from "node:util";
import {
  type Logger,
  type PlopActionHooksChanges,
  type PlopActionHooksFailures,
} from "../types.js";

const prefix: string = styleText("blueBright", "create-webpack");
const getLogger = (): Logger => ({
  error: (val) => console.error(`[${prefix}] ⛔${styleText("red", val)}`),
  warn: (val) => console.warn(`[${prefix}] ⚠️${styleText("yellow", val)}`),
  info: (val) => console.info(`[${prefix}] ℹ️ ${styleText("cyan", val)}`),
  success: (val) => console.log(`[${prefix}] ✅ ${styleText("green", val)}`),
  log: (val) => console.log(`[${prefix}] 📃${val}`),
  raw: (val) => console.log(val),
});
const logger = getLogger();

const typeDisplay: Record<string, string> = {
  function: styleText("yellow", "-> "),
  add: styleText("green", "create "),
  addMany: styleText("green", "create "),
  modify: `${styleText("blue", "modify")}${styleText("green", "+")}${styleText("red", "- ")}`,
  overwrite: styleText("red", "overwrite "),
  append: styleText("green", "append_+ "),
  skip: styleText("yellow", "skip "),
  identical: styleText("greenBright", "identical "),
  create: styleText("green", "create "),
};

function onSuccessHandler(change: PlopActionHooksChanges): void {
  switch (change.type) {
    case "generate-files": {
      for (const line of change.path.split("\n")) {
        const [operationType = "", renderPath = ""] = line.split("|", 2);
        console.log(
          `\t${typeDisplay[operationType]} ${normalize(relative(process.cwd(), renderPath))}`,
        );
      }
      break;
    }
    case "install-dependencies": {
      logger.success(change.path);
      break;
    }
  }
}

function onFailureHandler(failure: PlopActionHooksFailures): void {
  throw new Error(failure.error);
}

export { logger, onFailureHandler, onSuccessHandler };
