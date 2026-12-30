import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt: { ignorePatterns: ["src/*.json", "CHANGELOG.md", "dist/**"] },
  lint: { ignorePatterns: ["dist/**"], options: { typeAware: true, typeCheck: true } },
});
