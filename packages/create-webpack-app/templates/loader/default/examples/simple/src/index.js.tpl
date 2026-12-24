import esmModule from "./static-esm-module";

setTimeout(() => {
  import("./lazy-module").then((lazyModule) => {
    console.log(lazyModule.default);
  });
}, 300);

console.log(esmModule);
