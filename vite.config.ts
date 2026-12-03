import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import pkg from './package.json' with { type: 'json' }

/**
 * Inyecta automáticamente la URL absoluta del sitio en los meta tags Open Graph
 * usando las variables de entorno de Netlify (`URL` / `DEPLOY_PRIME_URL`) o `VITE_SITE_URL`,
 * requisito clave para que WhatsApp muestre siempre la vista previa con imagen.
 */
function ogSiteUrlPlugin(): Plugin {
  const siteUrl = (
    process.env.VITE_SITE_URL ||
    process.env.URL ||
    process.env.DEPLOY_PRIME_URL ||
    ''
  ).replace(/\/+$/, '')

  return {
    name: 'og-site-url',
    transformIndexHtml(html) {
      return html.replace(/%SITE_URL%/g, siteUrl)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), ogSiteUrlPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
