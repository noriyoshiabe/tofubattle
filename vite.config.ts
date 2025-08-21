import { defineConfig, loadEnv } from "vite"
import GLTFLoader from "./plugin/GLTFLoader";
import FakerLoader from "./plugin/FakerLoader";

export default defineConfig(({ mode }) => {
  const viteEnv = loadEnv(mode, process.cwd())

  return {
    plugins: [
      GLTFLoader(),
      FakerLoader(),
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
