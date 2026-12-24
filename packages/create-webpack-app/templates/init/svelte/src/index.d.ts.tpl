declare module "*.svelte" {
  import { type Component } from "svelte";

  const component: Component;
  export default component;
}

declare module "*.css";
declare module "*.scss";
declare module "*.less";
declare module "*.styl";
declare module "*.png";
declare module "*.jpg";
declare module "*.gif";
declare module "*.svg";
declare module "*.ttf";
declare module "*.woff";
declare module "*.woff2";
declare module "*.eot";
