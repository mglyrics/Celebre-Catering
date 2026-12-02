import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { apiRouter } from './src/server/routes';
import { renderSeoHtmlForPath } from './src/server/seoHtmlGenerator';
import { normalizePathname } from './src/data/seoCatalog';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_SEO_PREFIXES = ['/menu/', '/about/', '/contact/', '/policies/', '/meals/'];

function isPublicSeoRoute(reqPath: string): boolean {
  const norm = normalizePathname(reqPath);
  if (norm === '/') return true;
  return PUBLIC_SEO_PREFIXES.some((p) => norm === p || norm.startsWith('/meals/'));
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(cors());
  app.use(
    express.json({
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );

  // Mount API endpoints
  app.use('/api', apiRouter);

  // Health check
  app.get('/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
  });

  if (!isProd) {
    // Development mode: Mount Vite dev server middleware
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });

    app.use(async (req, res, next) => {
      if (req.method !== 'GET' || !isPublicSeoRoute(req.path)) {
        return next();
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(templatePath, 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const rendered = renderSeoHtmlForPath(transformed, req.path);
        const status = rendered.found ? 200 : 404;
        res.status(status).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(rendered.html);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    // Production mode: Serve built static assets from dist/
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { redirect: false }));

    app.get('*', (req, res) => {
      const norm = normalizePathname(req.path);
      if (isPublicSeoRoute(norm)) {
        const rel = norm.replace(/^\/+/, '').replace(/\/+$/, '');
        const candidate = rel ? path.resolve(distPath, rel, 'index.html') : path.resolve(distPath, 'index.html');
        if (fs.existsSync(candidate)) {
          return res.status(200).sendFile(candidate);
        }
        if (norm.startsWith('/meals/')) {
          const baseHtml = fs.readFileSync(path.resolve(distPath, 'index.html'), 'utf8');
          const rendered = renderSeoHtmlForPath(baseHtml, req.path);
          return res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(rendered.html);
        }
      }
      return res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Celebre Catering Server] Listening on http://0.0.0.0:${PORT}`);

    // Non-blocking schema and column migration check on boot
    if (process.env.DATABASE_URL) {
      import('./src/lib/prisma').then(({ getPrismaClient }) => {
        const client = getPrismaClient();
        if (client) {
          import('./src/server/schemaInit').then(({ ensureSchemaReady }) => {
            ensureSchemaReady(client).then(res => {
              console.log('[SchemaInit] Boot schema check completed:', { success: res.success, tables: res.tablesFound.length, columnsEnsured: res.columnsEnsured });
            }).catch(err => {
              console.warn('[SchemaInit] Boot schema check warning:', err?.message || err);
            });
          }).catch(() => {});
        }
      }).catch(() => {});
    }
  });
}

startServer().catch(err => {
  console.error('[Celebre Catering Server] Failed to start:', err);
  process.exit(1);
});
