import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { vercelApiPlugin } from './vite-plugin-api.ts'
import { seoPlugin } from './vite-plugin-seo.ts'

export default defineConfig(({ mode }) => {
  // loadEnv('', ...) copies all of process.env over .env files. A previous
  // Neon URL then sticks across Vite restarts even after .env is edited.
  delete process.env.POSTGRES_URL
  delete process.env.POSTGRES_PRISMA_URL
  delete process.env.DATABASE_URL

  const env = loadEnv(mode, process.cwd(), '')
  for (const [key, value] of Object.entries(env)) {
    process.env[key] = value
  }

  const homeServer = process.env.HOME_SERVER === '1'

  return {
    plugins: [react(), tailwindcss(), seoPlugin(), vercelApiPlugin()],
    optimizeDeps: {
      include: ['react-icons/md'],
    },
    server: {
      // Home server is reached through a tunnel. Bind only localhost so the
      // database port is never what the internet talks to.
      host: homeServer ? '127.0.0.1' : undefined,
      port: homeServer ? 5173 : undefined,
      strictPort: homeServer,
      allowedHosts: homeServer ? true : undefined,
      hmr: homeServer ? false : undefined,
      watch: {
        // Local Postgres writes WAL files every few seconds; watching them
        // full-reloads the app and makes the UI "disappear".
        ignored: ['**/data/pg/**', '**/public/uploads/**', '**/.cache/**', '**/data/backups/**'],
      },
    },
  }
})
