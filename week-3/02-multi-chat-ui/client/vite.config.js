import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// /api is proxied to the Week 3 tutor backend (Assignment 01 by default).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    server: { port: 5176, strictPort: true, proxy: { "/api": env.VITE_API_TARGET || "http://localhost:8101" } },
  };
});
