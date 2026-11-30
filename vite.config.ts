import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, Plugin} from 'vite';
import {PUBLIC_MEAL_CATALOG} from './src/data/seoCatalog';
import {renderSeoHtmlForPath} from './src/server/seoHtmlGenerator';

function celebreSeoPrerenderPlugin(): Plugin {
  return {
    name: 'celebre-seo-prerender',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const baseIndexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(baseIndexPath)) return;

      const baseHtml = fs.readFileSync(baseIndexPath, 'utf8');
      const staticRoutes = [
        '/',
        '/menu/',
        '/about/',
        '/contact/',
        '/policies/',
        ...PUBLIC_MEAL_CATALOG.map((m) => m.urlPath),
      ];

      for (const routePath of staticRoutes) {
        const {html} = renderSeoHtmlForPath(baseHtml, routePath);
        const rel = routePath.replace(/^\/+/, '').replace(/\/+$/, '');
        const outDir = rel ? path.join(distDir, rel) : distDir;
        fs.mkdirSync(outDir, {recursive: true});
        fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
      }
      console.log(`[Celebre SEO] Pre-rendered ${staticRoutes.length} crawlable HTML pages into dist/`);
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), celebreSeoPrerenderPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
