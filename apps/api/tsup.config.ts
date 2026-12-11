import { defineConfig } from 'tsup'

// The shared package ships TypeScript source, so it is bundled in; other dependencies stay in node_modules.
export default defineConfig({
  entry: { server: 'src/server.ts', migrate: 'src/db/migrate-cli.ts', seed: 'src/db/seed/cli.ts' },
  format: 'esm',
  target: 'node22',
  noExternal: ['@volta/shared'],
  clean: true,
})
