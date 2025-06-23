import { defineConfig } from 'vite'
import GLTFLoader from "./plugin/GLTFLoader";

export default defineConfig({
  plugins: [
    GLTFLoader(),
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
