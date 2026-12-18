// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import mdx from "@astrojs/mdx";

export default defineConfig({
  site: "https://hoijunkim.github.io",
  trailingSlash: "ignore",
  // MDX only for posts whose figures you can change; every other post stays .md
  integrations: [sitemap(), mdx()],
  build: {
    // one stylesheet in the head rather than a pile of <link>s; the whole site
    // is a few KB of CSS
    inlineStylesheets: "auto",
  },
  markdown: {
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
      wrap: false,
    },
  },
});
