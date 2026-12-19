import react from "@vitejs/plugin-react";
export default {
  root: "src",
  publicDir: "../public",
  base: "/alaska-2027/",
  plugins: [
    react(),
    {
      name: "update-entry",
      apply: "build" as const,
      enforce: "post" as const,
      transform(code: string, id: string) {
        if (id.endsWith("/index.html"))
          return code + '\nexport {mountV1} from "./main.tsx";';
      },
    },
  ],
  build: {
    rolldownOptions: { preserveEntrySignatures: "strict" },
    outDir: "../dist",
    emptyOutDir: true,
  },
};
