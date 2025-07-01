import { defineConfig } from "vite"
import GLTFLoader from "./plugin/GLTFLoader";
import FakerLoader from "./plugin/FakerLoader";

export default defineConfig({
  plugins: [
    GLTFLoader(),
    FakerLoader(),
  ],  
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8080/",
        changeOrigin: true,
      },
    },
  },
  define: {
    __VERSION__: JSON.stringify(process.env.npm_package_version),
  },
})
