import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { recover } from "./recover";

// Content Security Policy, added to the built page only (the dev server needs inline scripts).
const csp: Plugin = {
  name: "csp",
  apply: "build",
  transformIndexHtml: () => [{
    tag: "meta",
    injectTo: "head-prepend",
    attrs: {
      "http-equiv": "Content-Security-Policy",
      content: "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'",
    },
  }],
};

const html = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig(({ command }) => ({
  // GitHub Pages serves the site under /Nagina/.
  base: command === "build" ? "/Nagina/" : "/",
  plugins: [recover(), react(), csp],
  // One HTML file per page. All of them load the same script, which picks the page from data-page.
  build: {
    rollupOptions: {
      input: {
        home: html("./index.html"),
        design: html("./design/index.html"),
        collection: html("./collection/index.html"),
        size: html("./size/index.html"),
        about: html("./about/index.html"),
        contact: html("./contact/index.html"),
      },
    },
  },
  server: { port: 5194 },
}));
