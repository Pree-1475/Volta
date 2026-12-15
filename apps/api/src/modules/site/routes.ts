import fs from 'node:fs/promises'
import path from 'node:path'
import fastifyStatic from '@fastify/static'
import { eq } from 'drizzle-orm'
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { redirects } from '../../db/schema'
import { resolvePageMeta, type PageMeta } from './meta'

const escapeHtml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
/** Keeps "</script>" inside editor-supplied text from ending the JSON-LD tag. */
const safeJson = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c')

function injectMeta(html: string, meta: PageMeta, url: string) {
  const tags = [
    `<meta name="application-name" content="${escapeHtml(meta.brand)}" />`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(url)}" />`,
    meta.image ? `<meta property="og:image" content="${escapeHtml(meta.image)}" />` : '',
    `<script type="application/ld+json">${safeJson(meta.jsonLd)}</script>`,
  ].filter(Boolean)
  // The built index.html carries generic title/description/og tags; replace them rather than duplicate.
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`)
    .replace(/\s*<meta (?:name="(?:description|application-name)"|property="og:(?:title|description)")[^>]*>/gi, '')
    .replace('</head>', `    ${tags.join('\n    ')}\n  </head>`)
}

/** Serves local media, the admin app at /admin, and the storefront's static assets. */
export async function siteRoutes(app: FastifyInstance) {
  const { ADMIN_DIR, STOREFRONT_DIR } = app.config

  if (app.storage.localDir) {
    await app.register(fastifyStatic, {
      root: app.storage.localDir,
      prefix: '/media/',
      decorateReply: false,
      cacheControl: false, // otherwise the plugin overwrites the Cache-Control set below
      setHeaders: (reply) => void reply.header('Cache-Control', 'public, max-age=31536000, immutable'),
    })
  }

  if (ADMIN_DIR) {
    const adminHtml = await fs.readFile(path.join(ADMIN_DIR, 'index.html'), 'utf8')
    await app.register(fastifyStatic, {
      root: path.join(ADMIN_DIR, 'assets'),
      prefix: '/admin/assets/',
      decorateReply: false,
      cacheControl: false, // otherwise the plugin overwrites the Cache-Control set below
      setHeaders: (reply) => void reply.header('Cache-Control', 'public, max-age=31536000, immutable'),
    })
    const serveAdmin = async (_req: FastifyRequest, reply: FastifyReply) => reply.type('text/html; charset=utf-8').header('Cache-Control', 'no-cache').send(adminHtml)
    app.get('/admin', async (_req, reply) => reply.redirect('/admin/'))
    app.get('/admin/', serveAdmin)
    app.get('/admin/*', serveAdmin)
  }

  if (STOREFRONT_DIR) {
    // Every file of the build (hashed /assets, plus anything from the storefront's public/ folder). index.html is
    // excluded because it is served through the 404 handler below, with the page's SEO tags added.
    await app.register(fastifyStatic, {
      root: STOREFRONT_DIR,
      prefix: '/',
      wildcard: false,
      index: false,
      globIgnore: ['**/index.html'],
      decorateReply: false,
      cacheControl: false, // otherwise the plugin overwrites the Cache-Control set below
      setHeaders: (reply, filePath) =>
        void reply.header('Cache-Control', filePath.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'),
    })
  }
}

/**
 * The one 404 handler. API and media misses get JSON; anything else is a storefront URL: apply
 * redirects, then serve the SPA with SEO tags, using a real 404 status when the URL matches nothing.
 */
export async function createNotFoundHandler(app: FastifyInstance) {
  const { STOREFRONT_DIR, SITE_URL } = app.config
  const storefrontHtml = STOREFRONT_DIR ? await fs.readFile(path.join(STOREFRONT_DIR, 'index.html'), 'utf8') : null

  return async (req: FastifyRequest, reply: FastifyReply) => {
    const urlPath = decodeURIComponent((req.url.split('?')[0] || '/').replace(/(.)\/+$/, '$1'))
    if (urlPath.startsWith('/api/') || urlPath.startsWith('/media/') || !storefrontHtml || req.method !== 'GET') {
      return reply.code(404).send({ error: { code: 'not_found', message: 'Not found' } })
    }

    const [redirect] = await app.db.select().from(redirects).where(eq(redirects.fromPath, urlPath)).limit(1)
    if (redirect) return reply.redirect(redirect.toPath, redirect.statusCode)

    const meta = await resolvePageMeta(app.db, app.storage, SITE_URL, urlPath)
    return reply
      .code(meta.status)
      .type('text/html; charset=utf-8')
      .header('Cache-Control', 'no-cache')
      .send(injectMeta(storefrontHtml, meta, `${SITE_URL}${urlPath === '/' ? '' : urlPath}`))
  }
}
