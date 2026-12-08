import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';

// version affichée dans les rapports de bug : commit + date (Cloudflare fournit le commit dans WORKERS_CI_COMMIT_SHA)
function build() {
  let sha = process.env.WORKERS_CI_COMMIT_SHA || '';
  if (!sha) { try { sha = execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (_) { sha = 'local'; } }
  return `${sha.slice(0, 7)}-${new Date().toISOString().slice(0, 10)}`;
}

export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(build()) },
  // pas de carte de source publiée : pour traduire la pile d'appels d'un rapport, on reconstruit le même commit en local
  build: { target: 'es2020', assetsInlineLimit: 0 },
  server: { port: 5173 },
});
