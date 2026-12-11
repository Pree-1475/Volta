import type { FastifyInstance } from 'fastify'
import { ZodError } from 'zod'
import { HttpError } from '../lib/http'

/** One error shape for the whole API: { error: { code, message, fields? } }. */
export function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((err: unknown, req, reply) => {
    if (err instanceof ZodError) {
      const fields: Record<string, string> = {}
      for (const i of err.issues) fields[i.path.join('.') || '_'] ??= i.message
      return reply.status(400).send({ error: { code: 'validation_failed', message: 'Please check the highlighted fields', fields } })
    }
    if (err instanceof HttpError) {
      return reply.status(err.statusCode).send({ error: { code: err.code, message: err.message, fields: err.fields } })
    }
    const status = (err as { statusCode?: number }).statusCode
    if (status && status >= 400 && status < 500) {
      return reply.status(status).send({ error: { code: (err as { code?: string }).code ?? 'bad_request', message: (err as Error).message } })
    }
    req.log.error({ err }, 'Unhandled error')
    return reply.status(500).send({ error: { code: 'internal', message: 'Something went wrong' } })
  })

  app.setNotFoundHandler((req, reply) => {
    if (req.url.startsWith('/api/')) return reply.status(404).send({ error: { code: 'not_found', message: 'No such endpoint' } })
    return reply.status(404).send('Not found')
  })
}
