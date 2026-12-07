const variant = new URL(import.meta.url).searchParams.get("variant");

export default variant === "dev-server"
  ? { devServer: { host: "127.0.0.1", port: 9000 } }
  : { resolve: { extensions: [".ts", "..."] } };
