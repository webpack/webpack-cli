/**
 * Node.js 22.18 and 23.6 are the first versions which strip types by default, older ones need
 * a loader for `webpack.config.ts`
 * TODO in the next major release: support only Node.js 22.18 and newer and remove this helper
 * @param {string} nodeVersion version of Node.js which will run the build
 * @returns {string[]} packages to install
 */
export default function getTypescriptConfigPackages(
  nodeVersion: string = process.versions.node,
): string[] {
  const [major, minor] = nodeVersion.split(".").map(Number);
  const stripsTypes = major > 23 || (major === 23 && minor >= 6) || (major === 22 && minor >= 18);

  return stripsTypes ? [] : ["tsx"];
}
