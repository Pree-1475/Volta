import type { FastifyInstance } from 'fastify'
import { and, asc, eq, ne } from 'drizzle-orm'
import { z } from 'zod'
import { userCreateInput, userUpdateInput } from '@volta/shared'
import { sessions, users } from '../../db/schema'
import { audit } from '../../lib/audit'
import { badRequest, notFound, rethrowUnique } from '../../lib/http'
import { hashPassword } from '../../lib/password'
import { requireOwner } from '../../plugins/auth'

const idParam = z.object({ id: z.string().uuid() })
const cols = { id: users.id, username: users.username, name: users.name, role: users.role, active: users.active, lastLoginAt: users.lastLoginAt, createdAt: users.createdAt }

/** Owner-only user management. Accounts are deactivated, never deleted, so the audit trail stays meaningful. */
export async function userRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireOwner)

  app.get('/users', async () => ({ items: await app.db.select(cols).from(users).orderBy(asc(users.createdAt)) }))

  app.post('/users', async (req, reply) => {
    const input = userCreateInput.parse(req.body)
    try {
      const [row] = await app.db.insert(users).values({ username: input.username, name: input.name, role: input.role, passwordHash: await hashPassword(input.password) }).returning(cols)
      await audit(app.db, req, { action: 'create', entity: 'user', entityId: row!.id, summary: `Added ${input.role} ${input.username}` })
      return reply.status(201).send(row)
    } catch (e) {
      rethrowUnique(e, 'username', 'That ID is already taken')
    }
  })

  app.put('/users/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    const input = userUpdateInput.parse(req.body)
    const [existing] = await app.db.select().from(users).where(eq(users.id, id)).limit(1)
    if (!existing) throw notFound('User')

    const losesOwner = existing.role === 'owner' && existing.active && (input.role !== 'owner' || !input.active)
    if (losesOwner) {
      const others = await app.db.select({ id: users.id }).from(users).where(and(eq(users.role, 'owner'), eq(users.active, true), ne(users.id, id)))
      if (others.length === 0) throw badRequest('There must always be one active owner')
    }
    const [row] = await app.db
      .update(users)
      .set({ name: input.name, role: input.role, active: input.active, ...(input.password ? { passwordHash: await hashPassword(input.password) } : {}), updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning(cols)
    if (!input.active || input.password) await app.db.delete(sessions).where(eq(sessions.userId, id))
    await audit(app.db, req, { action: 'update', entity: 'user', entityId: id, summary: `Updated ${existing.username}` })
    return row
  })
}
