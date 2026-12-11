import type { FastifyInstance } from 'fastify'
import { eq, lt } from 'drizzle-orm'
import { changePasswordInput, loginInput } from '@volta/shared'
import { sessions, users } from '../../db/schema'
import { audit } from '../../lib/audit'
import { badRequest, HttpError, unauthorized } from '../../lib/http'
import { hashPassword, verifyPassword } from '../../lib/password'
import { randomToken, sha256 } from '../../lib/tokens'
import { SESSION_COOKIE } from '../../plugins/auth'

const MAX_FAILED = 5
const LOCK_MINUTES = 15
// Verified when the ID is unknown so response time does not reveal which IDs exist.
const DUMMY_HASH = 'scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(64).toString('base64')

const publicUser = (u: { id: string; username: string; name: string; role: 'owner' | 'editor' }) => ({ id: u.id, username: u.username, name: u.name, role: u.role })

/** Sign-in. Not behind the auth hook. */
export async function loginRoutes(app: FastifyInstance) {
  app.post('/auth/login', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (req, reply) => {
    const { username, password } = loginInput.parse(req.body)
    const [user] = await app.db.select().from(users).where(eq(users.username, username)).limit(1)
    const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH)
    const invalid = new HttpError(401, 'invalid_credentials', 'Incorrect ID or password')

    if (user?.lockedUntil && user.lockedUntil > new Date()) throw new HttpError(429, 'locked', 'Too many attempts. Try again in a few minutes.')
    if (!user || !user.active || !ok) {
      if (user) {
        const failed = user.failedLogins + 1
        await app.db.update(users).set({ failedLogins: failed >= MAX_FAILED ? 0 : failed, lockedUntil: failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null }).where(eq(users.id, user.id))
      }
      throw invalid
    }

    const token = randomToken()
    const csrfToken = randomToken(24)
    const expiresAt = new Date(Date.now() + app.config.SESSION_DAYS * 86_400_000)
    await app.db.insert(sessions).values({ id: sha256(token), userId: user.id, csrfToken, expiresAt })
    await app.db.update(users).set({ failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() }).where(eq(users.id, user.id))
    await app.db.delete(sessions).where(lt(sessions.expiresAt, new Date())) // tidy expired sessions

    req.user = publicUser(user)
    await audit(app.db, req, { action: 'login', entity: 'user', entityId: user.id, summary: `${user.username} signed in` })
    reply.setCookie(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: app.config.cookieSecure, path: '/', expires: expiresAt })
    return { user: publicUser(user), csrfToken }
  })
}

/** Requires a session (the auth hook is applied by the parent scope). */
export async function accountRoutes(app: FastifyInstance) {
  app.get('/auth/me', async (req) => ({ user: req.user, csrfToken: req.csrfToken }))

  app.post('/auth/logout', async (req, reply) => {
    const token = req.cookies[SESSION_COOKIE]
    if (token) await app.db.delete(sessions).where(eq(sessions.id, sha256(token)))
    await audit(app.db, req, { action: 'logout', entity: 'user', entityId: req.user!.id, summary: `${req.user!.username} signed out` })
    reply.clearCookie(SESSION_COOKIE, { path: '/' })
    return reply.status(204).send()
  })

  app.post('/auth/change-password', { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, async (req, reply) => {
    const { currentPassword, newPassword } = changePasswordInput.parse(req.body)
    const [user] = await app.db.select().from(users).where(eq(users.id, req.user!.id)).limit(1)
    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) throw unauthorized('Current password is incorrect')
    if (currentPassword === newPassword) throw badRequest('Choose a different password')
    await app.db.update(users).set({ passwordHash: await hashPassword(newPassword), updatedAt: new Date() }).where(eq(users.id, user.id))
    // Sign out every other device.
    const keep = sha256(req.cookies[SESSION_COOKIE] ?? '')
    const all = await app.db.select({ id: sessions.id }).from(sessions).where(eq(sessions.userId, user.id))
    for (const s of all) if (s.id !== keep) await app.db.delete(sessions).where(eq(sessions.id, s.id))
    return reply.status(204).send()
  })
}
