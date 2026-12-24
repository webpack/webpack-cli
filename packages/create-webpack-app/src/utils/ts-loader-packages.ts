/**
 * `ts-loader` 10 needs TypeScript 7 and Node.js 22.12, `ts-loader` 9 fails on TypeScript 7,
 * so the versions which work together are installed
 * TODO in the next major release: always install the latest versions when Node.js 20 is dropped
 * @param {string} nodeVersion version of Node.js which will run the build
 * @returns {string[]} packages to install
 */
export default function getTsLoaderPackages(nodeVersion: string = process.versions.node): string[] {
  const [major, minor] = nodeVersion.split(".").map(Number);

  return major > 22 || (major === 22 && minor >= 12)
    ? ["typescript@7", "ts-loader@10"]
    : ["typescript@6", "ts-loader@9"];
}
