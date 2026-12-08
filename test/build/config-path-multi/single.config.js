const LogConfigPathPlugin = require("./log-config-path-plugin");

module.exports = {
  name: "single",
  mode: "development",
  cache: {
    type: "filesystem",
  },
  plugins: [new LogConfigPathPlugin()],
};
