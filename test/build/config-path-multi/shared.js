const LogConfigPathPlugin = require("./log-config-path-plugin");

module.exports = {
  name: "shared",
  mode: "development",
  cache: {
    type: "filesystem",
  },
  plugins: [new LogConfigPathPlugin()],
};
