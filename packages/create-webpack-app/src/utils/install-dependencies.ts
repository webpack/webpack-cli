import {
  type ChildProcess,
  type SpawnOptionsWithStdioTuple,
  type StdioNull,
  type StdioPipe,
  spawn,
} from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { type NodePlopAPI } from "node-plop";

export default async function installDependencies(plop: NodePlopAPI) {
  const __dirname = dirname(fileURLToPath(import.meta.url));

  plop.setPlopfilePath(resolve(__dirname, "../plopfile.js"));
  plop.setDefaultInclude({ actions: true });
  plop.setActionType("install-dependencies", (answers, config) => {
    const options: SpawnOptionsWithStdioTuple<
      StdioNull,
      StdioNull | StdioPipe,
      StdioPipe | StdioNull
    > = {
      cwd: config.path,
      stdio: [
        "inherit", // Use parent's stdio configuration
        process.stdout.isTTY ? "inherit" : "pipe", // Pipe child process' stdout to parent's stdout
        process.stderr.isTTY ? "inherit" : "pipe", // Pipe child process' stderr to parent's stderr
      ],
    };

    // promise to complete subprocess of installing packages and return a message
    const returnPromise = new Promise<string>((resolve, reject) => {
      const returnMessage = "Project dependencies installed successfully!";
      const { packageManager } = answers;
      const packages = config.packages.length === 1 ? [config.packages[0]] : config.packages;
      const installOptions: Record<string, string[]> = {
        npm: ["install", "--save-dev"],
        yarn: ["add", "-D"],
        pnpm: ["install", "--save-dev"],
      };
      const args = [...installOptions[packageManager], ...packages];
      // Package managers are `.cmd` files on Windows, which only run in a shell. Arguments are
      // known options and package names, which a shell doesn't change.
      const npmInstallPackages: ChildProcess =
        process.platform === "win32"
          ? spawn([packageManager, ...args].join(" "), { ...options, shell: true })
          : spawn(packageManager, args, options);
      npmInstallPackages.stdout?.on("data", (data) => {
        console.log(data.toString());
      });
      npmInstallPackages.stderr?.on("data", (data) => {
        console.warn(data.toString());
      });
      npmInstallPackages.on("exit", (code) => {
        if (code === 0) {
          resolve(returnMessage);
        } else {
          reject(new Error(`Error occurred while installing packages\n Exit code: ${code}`));
        }
      });
    });
    return returnPromise;
  });
}
