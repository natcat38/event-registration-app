import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  // LinkedIn, Facebook and Slack ignore a relative og:image, so set VITE_SITE_URL at build time once the app is hosted.
  const siteUrl = (loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL ?? '').replace(/\/+$/, '');
  return {
    plugins: [
      react(),
      {
        name: 'absolute-og-image',
        transformIndexHtml: (html: string) =>
          html.replace('content="/og-image.png"', `content="${siteUrl}/og-image.png"`),
      },
    ],
    server: { port: 8001, strictPort: true },
    // Pure *.test.ts files stay on the default 'node' environment; each *.test.tsx
    // file opts into jsdom itself via a `// @vitest-environment jsdom` docblock.
    test: {
      environment: 'node',
    },
  };
});
