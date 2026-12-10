import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The Express backend keeps running on port 5000 (nothing changed there).
// Vite runs the React app on port 5173 and forwards these URLs to Express,
// so the browser still thinks everything is ONE origin and the JWT cookie keeps working.
const backend = "http://localhost:5000";

export default defineConfig({
  plugins: [react()], // this plugin runs Babel: it turns JSX into normal JavaScript
  server: {
    port: 5173,
    proxy: {
      "/api": backend,        // all REST API calls
      "/uploads": backend,    // profile pictures
      "/html": backend,       // your old pages (Leaderboard, Players, Profile, Settings, Admin, About)
      "/style.css": backend,  // CSS used by those old pages
      "^/js/": backend,       // JS used by those old pages
    },
  },
});
