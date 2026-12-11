import fs from 'node:fs/promises'
import path from 'node:path'
import type { FastifyInstance } from 'fastify'
import fastifyStatic from '@fastify/static'
import { and, eq } from 'drizzle-orm'
import { categories, collections, products, redirects } from '../../db/schema'

function escapeHtml(s: string) {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function injectMeta(html: string, meta: { title: string; description: string; url: string; jsonLd?: unknown }) {
  let out = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`)
  const extra = [
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<link rel="canonical" href="${escapeHtml(meta.url)}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    meta.jsonLd ? `<script type="application/ld+json">${JSON.stringify(meta.jsonLd)}</script>` : '',
  ]
    .filter(Boolean)
    .join('\n    ')
  out = out.replace('</head>', `    ${extra}\n  </head>`)
  return out
}

export async function siteRoutes(app: FastifyInstance) {
  const adminDir = app.config.ADMIN_DIR
  const storefrontDir = app.config.STOREFRONT_DIR

  if (adminDir) {
    const adminHtml = await fs.readFile(path.join(adminDir, 'index.html'), 'utf8')
    await app.register(fastifyStatic, {
      root: adminDir,
      prefix: '/admin/',
      decorateReply: false,
      wildcard: false,
    })
    app.get('/admin', async (_, reply) => reply.redirect('/admin/'))
    app.get('/admin/*', async (req, reply) => {
      if (req.url.startsWith('/admin/assets/')) return reply.code(404).send({ error: { code: 'not_found', message: 'Asset not found' } })
      return reply.type('text/html; charset=utf-8').header('Cache-Control', 'no-cache').send(adminHtml)
    })
  }

  if (storefrontDir) {
    const storefrontHtml = await fs.readFile(path.join(storefrontDir, 'index.html'), 'utf8')
    await app.register(fastifyStatic, {
      root: path.join(storefrontDir, 'assets'),
      prefix: '/assets/',
      decorateReply: false,
      setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'),
    })

    app.setNotFoundHandler(async (req, reply) => {
      const urlPath = req.url.split('?')[0] || '/'
      if (urlPath.startsWith('/api/') || urlPath.startsWith('/media/')) {
        return reply.code(404).send({ error: { code: 'not_found', message: 'Not found' } })
      }

      const [redir] = await app.db.select().from(redirects).where(eq(redirects.fromPath, urlPath)).limit(1)
      if (redir) return reply.redirect(redir.toPath, redir.statusCode)

      const base = `${req.protocol}://${req.hostname}`
      let title = 'Volta — 18K Gold-Plated Jewellery & Pure Silver Idols'
      let description = 'Shop 18K gold-plated rings, necklaces, bracelets and hallmarked pure silver god idols.'
      let status = 200
      let jsonLd: unknown = { '@context': 'https://schema.org', '@type': 'Organization', name: 'Volta', url: base }

      if (urlPath.startsWith('/product/')) {
        const slug = urlPath.slice('/product/'.length)
        const [p] = await app.db.select().from(products).where(and(eq(products.slug, slug), eq(products.status, 'active'))).limit(1)
        if (!p) status = 404
        else {
          title = p.seoTitle || `${p.name} — Volta`
          description = p.seoDescription || p.description.slice(0, 160)
          jsonLd = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description }
        }
      } else if (urlPath.startsWith('/collections/')) {
        const slug = urlPath.slice('/collections/'.length)
        const [cat] = await app.db.select().from(categories).where(and(eq(categories.slug, slug), eq(categories.status, 'active'))).limit(1)
        const [col] = cat ? [null] : await app.db.select().from(collections).where(and(eq(collections.slug, slug), eq(collections.status, 'active'))).limit(1)
        if (!cat && !col) status = 404
        else {
          title = `${cat?.name || col?.title} — Volta`
          description = cat?.description || col?.description || description
        }
      }

      const html = injectMeta(storefrontHtml, { title, description, url: `${base}${urlPath}`, jsonLd })
      return reply.code(status).type('text/html; charset=utf-8').header('Cache-Control', 'no-cache').send(html)
    })
  }
}
