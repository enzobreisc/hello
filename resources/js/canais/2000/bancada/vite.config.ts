import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Bancada só de desenvolvimento: `npx vite --config resources/js/canais/2000/bancada/vite.config.ts --port 5200`
// e abra /resources/js/canais/2000/bancada/. Não entra no build do jogo.
const raiz = decodeURIComponent(
    new URL("../../../../../", import.meta.url).pathname,
);

export default defineConfig({
    root: raiz,
    publicDir: `${raiz}public`,
    plugins: [react()],
    server: { strictPort: true },
});
