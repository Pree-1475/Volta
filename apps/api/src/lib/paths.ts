import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** The apps/api folder. Found by walking up to `drizzle/`, so it is right both from `src/` and from the bundled `dist/`. */
function findApiRoot() {
  let dir = path.dirname(fileURLToPath(import.meta.url))
  while (!fs.existsSync(path.join(dir, 'drizzle'))) {
    const parent = path.dirname(dir)
    if (parent === dir) throw new Error('Could not find the api folder (no drizzle/ directory above this file)')
    dir = parent
  }
  return dir
}

export const API_ROOT = findApiRoot()
export const MIGRATIONS_DIR = path.join(API_ROOT, 'drizzle')
export const SEED_PHOTOS_DIR = path.join(API_ROOT, 'seed-assets', 'photos')
