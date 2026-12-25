import cookie from '@fastify/cookie'
import helmet from '@fastify/helmet'
import multipart from '@fastify/multipart'
import rateLimit from '@fastify/rate-limit'
import Fastify from 'fastify'
import type { Config } from './config'
import type { Db } from './db/client'
import { createMailer, type Mailer } from './lib/mailer'
import type { Storage } from './lib/storage'
import { registerErrorHandler } from './plugins/errors'
import { registerRoutes } from './routes'

export interface AppDeps { config: Config; db: Db; storage: Storage; mailer?: Mailer }

export async function buildApp({ config, db, storage, mailer }: AppDeps) {
  const app = Fastify({
    // Exactly one proxy (Cloud Run's front end) sits in front. `true` would trust a client-supplied X-Forwarded-For
    // and let anyone dodge the per-IP rate limits by changing it.
    trustProxy: (_address, hop) => hop < 1,
    bodyLimit: 2 * 1024 * 1024,
    logger: config.NODE_ENV === 'test' ? false : { level: config.LOG_LEVEL, ...(config.isProd ? {} : { transport: { target: 'pino-pretty', options: { colorize: true, ignore: 'pid,hostname' } } }) },
    genReqId: (req) => (req.headers['x-cloud-trace-context'] as string | undefined)?.split('/')[0] ?? crypto.randomUUID(),
  })

  app.decorate('config', config)
  app.decorate('db', db)
  app.decorate('storage', storage)
  app.decorate('mailer', mailer ?? createMailer(config))
  app.decorateRequest('user', null)
  app.decorateRequest('csrfToken', null)

  const mediaHost = /^https?:\/\//.test(config.PUBLIC_MEDIA_BASE_URL) ? [new URL(config.PUBLIC_MEDIA_BASE_URL).origin] : []
  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', ...mediaHost],
        mediaSrc: ["'self'", 'blob:', ...mediaHost],
        connectSrc: ["'self'"],
        workerSrc: ["'self'", 'blob:'],
        frameAncestors: ["'self'"],
        objectSrc: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
  await app.register(cookie)
  await app.register(rateLimit, { global: true, max: 300, timeWindow: '1 minute' })
  await app.register(multipart, { limits: { fileSize: 15 * 1024 * 1024, files: 1 } })

  registerErrorHandler(app)
  await registerRoutes(app)
  return app
}
