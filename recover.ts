import type { Plugin } from "vite";

/**
 * GitHub Pages keeps a page's HTML in the browser for about ten minutes, but a new deploy deletes the
 * old hashed script files at once. A visitor with the old HTML then asks for files that are gone (404)
 * and sees a blank page until they reload by hand. This small script, loaded first on every page,
 * reloads once by itself when a script or stylesheet of this site fails to load, or a lazy chunk does.
 * A one minute guard stops a loop if the network is really down.
 */
const CODE = `(function () {
  var KEY = "stale-reload";
  var here = document.currentScript && document.currentScript.src;
  if (!here) return;
  var assets = new URL("assets/", here).href;
  function again() {
    try {
      var last = Number(sessionStorage.getItem(KEY) || 0);
      if (Date.now() - last < 60000) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch (e) {
      return;
    }
    location.reload();
  }
  addEventListener("error", function (e) {
    var t = e.target;
    if (!t || t === window || !t.tagName) return;
    var url = t.src || t.href || "";
    if (url.indexOf(assets) === 0) again();
  }, true);
  addEventListener("vite:preloadError", function (e) {
    e.preventDefault();
    again();
  });
  addEventListener("unhandledrejection", function (e) {
    var r = e.reason;
    var m = typeof r === "string" ? r : (r && r.message) || "";
    if (/dynamically imported module|Importing a module script failed|Unable to preload CSS/i.test(m)) again();
  });
})();
`;

export function recover(): Plugin {
  let base = "/";
  return {
    name: "recover",
    apply: "build",
    configResolved: (config) => void (base = config.base),
    transformIndexHtml: () => [{ tag: "script", attrs: { src: `${base}recover.js` }, injectTo: "head-prepend" }],
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "recover.js", source: CODE });
    },
  };
}
