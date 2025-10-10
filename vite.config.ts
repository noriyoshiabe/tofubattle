import { defineConfig, loadEnv } from "vite";
import GLTFLoader from "./plugin/GLTFLoader";
import FakerLoader from "./plugin/FakerLoader";
import HTMLPlugin, { calcHash } from "./plugin/HTMLPlugin";
import ADSTextPlugin from "./plugin/ADSTextPlugin";

export default defineConfig(({ mode }) => {
  const viteEnv = loadEnv(mode, process.cwd());

  return {
    plugins: [
      GLTFLoader(),
      FakerLoader(),
      HTMLPlugin({
        META_TITLE: "Tofu - The High Speed Shooting Battle",
        META_DESCRIPTION: "Browser-based online game using WebRTC. Shoot tofu like crazy against players around the world or your friends!",
        ICON_SVG: "/logo.svg?" + calcHash("public/logo.svg"),
        ICON_APPLE_TOUCH: "/apple-touch-icon.png?" + calcHash("public/apple-touch-icon.png"),
        OGP_URL: viteEnv.VITE_BASE_URL,
        OGP_IMAGE_URL: viteEnv.VITE_BASE_URL + "ogp.png?" + calcHash("public/ogp.png"),
        AD_SENSE_META: viteEnv.VITE_AD_SENSE_META,
        AD_SENSE_SCRIPT: viteEnv.VITE_AD_SENSE_SCRIPT,
      }),
      ADSTextPlugin(mode),
    ],  
    server: {
      proxy: {
        "/api": {
          target: viteEnv.VITE_PROXY_URL || "http://localhost:8080/",
          changeOrigin: true,
        },
      },
    },
    define: {
      __VERSION__: JSON.stringify(process.env.npm_package_version),
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              return "vendor";
            }
            if (id.endsWith(".glb")) {
              return "gltf";
            }
            return null;
          },
        },
      },
    },
  };
});
