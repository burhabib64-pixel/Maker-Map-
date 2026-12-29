import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import surfaceMaterialsApi from './vite-plugins/surfaceMaterialsApi.js';
import playgroundRuntime from './vite-plugins/playgroundRuntime.js';

const enableApiProxy = process.env.VITE_ENABLE_API_PROXY === 'true';
const apiProxyConfig = enableApiProxy
  ? {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:6062',
        changeOrigin: true,
      },
    }
  : undefined;

function localApiFallback() {
  const handle = (req, res, next) => {
    const pathname = req.url?.split('?')[0] || '';
    if (!pathname.startsWith('/api/v1/')) return next();
    if (req.method === 'GET' && pathname === '/api/v1/auth/session') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ user: null }));
      return undefined;
    }
    if (req.method === 'POST' && (pathname === '/api/v1/analytics/visit' || pathname === '/api/v1/analytics/plugin-event')) {
      res.statusCode = 204;
      res.end();
      return undefined;
    }
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({
      error: {
        code: 'API_UNAVAILABLE',
        message: 'No account server is running in this preview environment.',
      },
    }));
    return undefined;
  };
  return {
    name: 'local-api-fallback',
    configureServer(server) {
      if (!enableApiProxy) server.middlewares.use(handle);
    },
    configurePreviewServer(server) {
      if (!enableApiProxy) server.middlewares.use(handle);
    },
  };
}

export default defineConfig({
  // Generated QA/release HTML files can refer to stale dependency-cache paths.
  // Only the application entry should seed the dev server's dependency scan.
  optimizeDeps: { entries: ['index.html'] },
  // Be explicit here: without the automatic runtime, JSX is compiled to
  // React.createElement and every JSX module must import a `React` binding.
  // The application uses the modern runtime throughout its components.
  esbuild: {
    jsx: 'automatic',
  },
  plugins: [react({ jsxRuntime: 'automatic' }), tailwindcss(), surfaceMaterialsApi(), playgroundRuntime(), localApiFallback()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  worker: {
    // The render worker loads optional world/export bundles dynamically, so it
    // must remain an ES-module graph rather than Vite's single-file IIFE mode.
    format: 'es',
  },
  server: {
    port: 3000,
    strictPort: false,
    host: '0.0.0.0',
    allowedHosts: true,
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
    cors: {
      origin: ['https://procedural-terrains.com'],
    },
    // Proxy to the optional local API server only when explicitly enabled.
    proxy: apiProxyConfig,
  },
  preview: {
    cors: {
      origin: ['https://procedural-terrains.com'],
    },
    proxy: apiProxyConfig,
  },
  test: {
    // The API owns its Node test runner. Keep Vitest focused on browser-side
    // terrain/editor modules instead of collecting api/tests/*.test.js.
    exclude: ['node_modules/**', 'dist/**', 'api/**'],
  },
  build: {
    // Split the rarely-changing heavy deps (three, react) into their own hashed
    // chunks so the browser keeps them in HTTP cache across app updates — only
    // the small app chunk re-downloads when our code changes.
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
});
