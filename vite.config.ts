import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function localApiDevPlugin(): Plugin {
  return {
    name: 'local-api-dev-routes',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      for (const [k, v] of Object.entries(env)) {
        if (!process.env[k]) process.env[k] = v;
      }

      const routes: Record<string, string> = {
        '/api/keepalive': '/api/keepalive.ts',
        '/api/signup': '/api/signup.ts',
        '/api/create-pix': '/api/create-pix.ts',
        '/api/check-pix': '/api/check-pix.ts',
        '/api/admin-subscriptions': '/api/admin-subscriptions.ts',
      };

      server.middlewares.use(
        async (req: IncomingMessage, res: ServerResponse, next) => {
          const urlPath = (req.url || '').split('?')[0];
          const modulePath = routes[urlPath];
          if (!modulePath) return next();

          try {
            let body: Record<string, unknown> = {};
            if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
              const chunks: Buffer[] = [];
              for await (const chunk of req) {
                chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
              }
              const raw = Buffer.concat(chunks).toString('utf8').trim();
              if (raw) {
                try {
                  body = JSON.parse(raw);
                } catch {
                  body = {};
                }
              }
            }

            const mod = await server.ssrLoadModule(modulePath);
            const handler = mod.default;

            const fakeReq = Object.assign(req, { body });
            const fakeRes = {
              status(code: number) {
                res.statusCode = code;
                return this;
              },
              json(payload: unknown) {
                if (!res.headersSent) {
                  res.setHeader('Content-Type', 'application/json; charset=utf-8');
                }
                res.end(JSON.stringify(payload));
                return this;
              },
            };

            await handler(fakeReq, fakeRes);
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                error: err instanceof Error ? err.message : 'Erro interno na API local.',
              })
            );
          }
        }
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiDevPlugin()],
  server: {
    port: 5173,
  },
});
