import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'


// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  // Dev only: set DEV_API_PROXY (e.g. https://acc.iitp.ac.in) and VITE_API_URL=/api in .env to send
  // API calls through the dev server, so a remote backend's CORS and cookie rules accept them.
  const proxyTarget = env.DEV_API_PROXY

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: proxyTarget
        ? {
            '/api': {
              target: proxyTarget,
              changeOrigin: true,
              secure: true,
              cookieDomainRewrite: 'localhost',
              headers: { origin: proxyTarget },
            },
          }
        : undefined,
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  }
})
