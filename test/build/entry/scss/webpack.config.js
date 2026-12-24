module.exports = {
  mode: "development",
  entry: {
    home: ["./home.js", "./home.scss"],
  },
  output: {
    filename: "[name].js",
  },
  module: {
    rules: [
      {
        test: /\.scss$/,
        type: "css/auto",
        use: ["sass-loader"],
      },
    ],
  },
};
