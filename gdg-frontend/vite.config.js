import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react()],
    server: {
      proxy: env.DEV_API_TARGET ? {
        '/backend': {
          target: env.DEV_API_TARGET,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/backend/, ''),
          configure(proxy) {
            // The browser calls this dev server; the upstream request is server-to-server.
            proxy.on('proxyReq', (request) => request.removeHeader('origin'))
          },
        },
      } : undefined,
    },
  }
})
