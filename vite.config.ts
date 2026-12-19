import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./": GitHub Pages 주소(https://<계정>.github.io/<저장소>/) 아래에서도 그대로 열리게 상대 경로로 빌드한다.
export default defineConfig({ base: "./", plugins: [react()] });
