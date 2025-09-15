import { loadEnv } from "vite";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";

export default function ADSTextPlugin(mode: string) {
  const viteEnv = loadEnv(mode, process.cwd());

  let outDir = "dist";

  let content = "";
  if (viteEnv.VITE_AD_SENSE_CLIENT_ID) {
    content += `google.com, ${viteEnv.VITE_AD_SENSE_CLIENT_ID.substring(3)}, DIRECT, f08c47fec0942fa0\n`;
  }

  return {
    name: "ads-text",
    configResolved(resolvedConfig) {
      outDir = resolvedConfig.build.outDir;
    },
    closeBundle: async () => {
      if (!content) {
        return;
      }

      await mkdir(outDir, { recursive: true });
      await writeFile( join(outDir, "ads.txt"), content);
    },
  }
}
