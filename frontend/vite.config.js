import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { visualizer } from "rollup-plugin-visualizer";

// En developpement comme en previsualisation du build, /api est relaye vers Django :
// le navigateur ne voit qu'une seule origine, ce qui garde les cookies de session et
// CSRF en SameSite=Lax.
const apiProxy = { "/api": { target: "http://127.0.0.1:8000", changeOrigin: false } };

// React, React DOM et React Router forment un seul bloc « vendor » : il change rarement,
// le navigateur le garde en cache d'une version de l'application a l'autre (un seul bloc
// se compresse aussi mieux que deux). Les icones Lucide n'ont volontairement pas de bloc
// a elles : importees une par une, chacune rejoint le chunk de la page qui l'utilise, et
// une page ne telecharge que ses icones.
function manualChunks(id) {
  const path = id.replaceAll("\\", "/"); // chemins Windows -> separateurs /
  const pkg = (...names) => names.some((n) => path.includes(`/node_modules/${n}/`));
  if (
    pkg("react", "react-dom", "scheduler", "react-router", "react-router-dom", "@remix-run/router")
  )
    return "vendor";
  return undefined;
}

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // `npm run analyze` : carte du bundle (stats.html) avec tailles brutes, gzip et brotli.
    mode === "analyze" &&
      visualizer({ filename: "stats.html", gzipSize: true, brotliSize: true, open: false }),
  ],
  build: {
    // Pas de polyfill modulepreload : tous les navigateurs cibles (Chrome, Edge, Firefox 115+,
    // Safari 17+) gerent <link rel="modulepreload">. Ailleurs, le prechargement est seulement
    // ignore ; le site fonctionne. Environ 0,6 Ko gzip de moins dans le chunk d'entree.
    modulePreload: { polyfill: false },
    // Terser plutot qu'esbuild : build un peu plus lent, mais environ 2 Ko gzip de moins sur le
    // JS charge a l'ouverture (mesure : 78,7 -> 76,8 Ko).
    minify: "terser",
    rollupOptions: { output: { manualChunks } },
  },
  server: { port: 5173, proxy: apiProxy },
  preview: { port: 4173, proxy: apiProxy },
  test: {
    environment: "node",
  },
}));
