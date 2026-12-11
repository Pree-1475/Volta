import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { Config } from '../config'

/** Where media files live. `put` stores bytes at `key`; `urlFor` is the public address. */
export interface Storage {
  put(key: string, body: Buffer, contentType: string): Promise<void>
  removePrefix(prefix: string): Promise<void>
  urlFor(key: string): string
  /** Directory to serve at /media in local mode, otherwise null. */
  localDir: string | null
}

export function createStorage(config: Config): Storage {
  if (config.STORAGE_DRIVER === 'gcs') return gcsStorage(config)
  return localStorage(config)
}

function localStorage(config: Config): Storage {
  const dir = path.resolve(config.LOCAL_MEDIA_DIR)
  const safe = (key: string) => {
    const full = path.resolve(dir, key)
    if (!full.startsWith(dir + path.sep)) throw new Error('Invalid storage key')
    return full
  }
  return {
    localDir: dir,
    async put(key, body) {
      const file = safe(key)
      await mkdir(path.dirname(file), { recursive: true })
      await writeFile(file, body)
    },
    async removePrefix(prefix) {
      await rm(safe(prefix), { recursive: true, force: true })
    },
    urlFor: (key) => `${config.PUBLIC_MEDIA_BASE_URL.replace(/\/$/, '')}/${key}`,
  }
}

function gcsStorage(config: Config): Storage {
  // Loaded lazily so local development never needs Google credentials.
  let bucket: import('@google-cloud/storage').Bucket | undefined
  const getBucket = async () => {
    if (!bucket) {
      const { Storage: GcsStorage } = await import('@google-cloud/storage')
      bucket = new GcsStorage().bucket(config.GCS_BUCKET!)
    }
    return bucket
  }
  return {
    localDir: null,
    async put(key, body, contentType) {
      const file = (await getBucket()).file(key)
      await file.save(body, { contentType, resumable: false, metadata: { cacheControl: 'public, max-age=31536000, immutable' } })
    },
    async removePrefix(prefix) {
      await (await getBucket()).deleteFiles({ prefix: `${prefix}/` })
    },
    urlFor: (key) => `${config.PUBLIC_MEDIA_BASE_URL.replace(/\/$/, '')}/${key}`,
  }
}
