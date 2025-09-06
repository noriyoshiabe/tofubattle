import crypto from "crypto";
import fs from "fs";

export default function HTMLPlugin(replaces: Record<string, string>) {
  return {
    name: "html-transform",
    transformIndexHtml: (html: string) => {
      for (let key in replaces) {
        html = html.replaceAll(`{${key}}`, replaces[key]);
      }
      return html;
    }
  }
}

export function calcHash(filepath: string) {
  const shasum = crypto.createHash("sha1");
  shasum.update(fs.readFileSync(filepath));
  return shasum.digest("hex").substring(0, 7);
}
