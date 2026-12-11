export class HttpError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message)
  }
}

export const notFound = (what = 'Item') => new HttpError(404, 'not_found', `${what} not found`)
export const badRequest = (message: string, fields?: Record<string, string>) => new HttpError(400, 'bad_request', message, fields)
export const conflict = (message: string, fields?: Record<string, string>) => new HttpError(409, 'conflict', message, fields)
export const forbidden = (message = 'You do not have permission to do that') => new HttpError(403, 'forbidden', message)
export const unauthorized = (message = 'Please sign in') => new HttpError(401, 'unauthorized', message)

/** Postgres unique-violation → friendly 409 naming the field. */
export function rethrowUnique(e: unknown, field: string, message: string): never {
  const err = e as { code?: string; cause?: { code?: string } }
  if (err?.code === '23505' || err?.cause?.code === '23505') throw conflict(message, { [field]: message })
  throw e
}
