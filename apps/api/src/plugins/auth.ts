import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { and, eq, gt } from 'drizzle-orm'
import { sessions, users } from '../db/schema'
import { forbidden, unauthorized } from '../lib/http'
import { sha256 } from '../lib/tokens'

export const SESSION_COOKIE = 'volta_sid'
const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/** Loads the session for this request. Throws 401 if absent/expired, and 403 if a state-changing call lacks the CSRF header. */
export async function requireAuth(this: FastifyInstance, req: FastifyRequest, _reply: FastifyReply) {
  const token = req.cookies[SESSION_COOKIE]
  if (!token) throw unauthorized()
  const [row] = await this.db
    .select({ csrf: sessions.csrfToken, id: users.id, username: users.username, name: users.name, role: users.role })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date()), eq(users.active, true)))
    .limit(1)
  if (!row) throw unauthorized('Your session has expired. Please sign in again.')
  if (MUTATING.has(req.method) && req.headers['x-csrf-token'] !== row.csrf) throw forbidden('Security check failed. Reload the page and try again.')
  req.user = { id: row.id, username: row.username, name: row.name, role: row.role }
  req.csrfToken = row.csrf
}

export const requireOwner = async (req: FastifyRequest) => {
  if (req.user?.role !== 'owner') throw forbidden('Only the owner can do that')
}
