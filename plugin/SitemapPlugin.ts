import crypto from "crypto";
import fs from "fs";

export default function SitemapPlugin(baseURL: string) {
  return {
    name: "sitemap-plugin",
    closeBundle() {
      const sitemap = fs.readFileSync(`${process.cwd()}/sitemap.xml`, "utf-8");
      fs.writeFileSync(`${process.cwd()}/dist/sitemap.xml`, sitemap.replaceAll("{BASE_URL}", baseURL));
    },
  }
}
