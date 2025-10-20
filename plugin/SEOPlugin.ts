import crypto from "crypto";
import fs from "fs";

type Params = {
  baseURL: string;
  templateDir: string;
};

export default function SEOPlugin(params: Params) {
  return {
    name: "seo-plugin",
    closeBundle() {
      const templateDir = `${process.cwd()}/${params.templateDir}`;
      const outputDir = `${process.cwd()}/dist`;

      const sitemapTemplate = fs.readFileSync(`${templateDir}/sitemap.xml`, "utf-8");
      const siteMapContent = sitemapTemplate.
        replaceAll("{BASE_URL}", params.baseURL).
        replaceAll("{LAST_MOD}", new Date().toISOString());
      fs.writeFileSync(`${outputDir}/sitemap.xml`, siteMapContent);

      const robotsTemplate = fs.readFileSync(`${templateDir}/robots.txt`, "utf-8");
      const robotsContent = robotsTemplate.replaceAll("{BASE_URL}", params.baseURL);
      fs.writeFileSync(`${outputDir}/robots.txt`, robotsContent);
    },
  }
}
