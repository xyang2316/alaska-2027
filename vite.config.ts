import react from "@vitejs/plugin-react";
export default {
  root: "src",
  publicDir: "../public",
  base: "/alaska-2027/",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true },
};
