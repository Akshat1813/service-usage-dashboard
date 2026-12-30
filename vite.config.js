import tailwind from "@tailwindcss/vite";
export default {
  build: {
    rollupOptions: { output: { manualChunks: { charts: ["recharts"] } } },
  },
  plugins: [tailwind()],
  esbuild: { jsx: "automatic" },
};
