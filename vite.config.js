import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const deleteAccountPage = fileURLToPath(new URL('./public/delete-account.html', import.meta.url))

export default defineConfig({
  plugins: [
    tailwindcss(),
    {
      name: 'delete-account-html-route',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const path = req.url?.split('?')[0]
          if (path === '/delete-account' || path === '/delete-account/' || path === '/oxy-journey/delete-account') {
            res.statusCode = 200
            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.end(readFileSync(deleteAccountPage))
            return
          }
          if (path === '/privacy-policy' || path === '/privacy-policy/' || path === '/oxy-journey/privacy-policy') {
            res.statusCode = 200
            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.end(readFileSync(fileURLToPath(new URL('./public/privacy-policy.html', import.meta.url))))
            return
          }
          next()
        })
      },
    },
  ],
})
