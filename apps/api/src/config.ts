import path from 'node:path'
import { z } from 'zod'

const bool = z.enum(['true', 'false']).transform((v) => v === 'true')

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(8080),
  DATABASE_URL: z.string().default('postgres://postgres:postgres@127.0.0.1:54329/postgres'),
  /** Neon pooled connections: keep this modest because every Cloud Run instance opens its own pool. */
  DB_POOL_MAX: z.coerce.number().int().min(1).default(10),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters').default('dev-only-secret-change-me-dev-only-secret'),
  SESSION_DAYS: z.coerce.number().default(14),
  /** Public address of the site, used in sitemaps and canonical URLs. */
  SITE_URL: z.string().default('http://localhost:5174'),
  STORAGE_DRIVER: z.enum(['local', 'gcs']).default('local'),
  LOCAL_MEDIA_DIR: z.string().default('.data/media'),
  GCS_BUCKET: z.string().optional(),
  /** Base URL that serves files from the bucket (CDN or storage.googleapis.com/<bucket>). */
  PUBLIC_MEDIA_BASE_URL: z.string().default('/media'),
  /** Built apps to serve from this same service in production. */
  STOREFRONT_DIR: z.string().optional(),
  ADMIN_DIR: z.string().optional(),
  COOKIE_SECURE: bool.optional(),
  /** Send "api only" CORS headers for these origins (dev only; production is same-origin). */
  CORS_ORIGINS: z.string().default(''),
  LOG_LEVEL: z.string().default('info'),
  SMTP_HOST: z.string().trim().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_USER: z.string().trim().default(''),
  SMTP_PASS: z.string().transform((v) => v.replace(/\s+/g, '')).default(''),
  SMTP_FROM: z.string().trim().default(''),
  EMAIL_FROM: z.string().trim().default(''),
})

export type Config = z.infer<typeof schema> & {
  cookieSecure: boolean
  isProd: boolean
  emailFrom: string
  smtpEnabled: boolean
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = schema.parse(env)
  const isProd = parsed.NODE_ENV === 'production'
  if (isProd && parsed.SESSION_SECRET.startsWith('dev-only')) throw new Error('SESSION_SECRET must be set in production')
  if (parsed.STORAGE_DRIVER === 'gcs' && !parsed.GCS_BUCKET) throw new Error('GCS_BUCKET is required when STORAGE_DRIVER=gcs')
  // Paths are made absolute once here so a relative value in .env cannot break static serving.
  const abs = (p: string | undefined) => (p ? path.resolve(p) : undefined)
  const emailFrom = parsed.EMAIL_FROM || parsed.SMTP_FROM || parsed.SMTP_USER
  return {
    ...parsed,
    LOCAL_MEDIA_DIR: path.resolve(parsed.LOCAL_MEDIA_DIR),
    STOREFRONT_DIR: abs(parsed.STOREFRONT_DIR),
    ADMIN_DIR: abs(parsed.ADMIN_DIR),
    SITE_URL: parsed.SITE_URL.replace(/\/$/, ''),
    isProd,
    cookieSecure: parsed.COOKIE_SECURE ?? isProd,
    emailFrom,
    smtpEnabled: parsed.NODE_ENV !== 'test' && Boolean(parsed.SMTP_HOST && parsed.SMTP_USER && parsed.SMTP_PASS && emailFrom),
  }
}
