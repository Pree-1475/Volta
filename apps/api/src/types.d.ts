import type { Config } from './config'
import type { Db } from './db/client'
import type { Storage } from './lib/storage'

export interface SessionUser { id: string; username: string; name: string; role: 'owner' | 'editor' }

declare module 'fastify' {
  interface FastifyInstance {
    config: Config
    db: Db
    storage: Storage
  }
  interface FastifyRequest {
    user: SessionUser | null
    csrfToken: string | null
  }
}
