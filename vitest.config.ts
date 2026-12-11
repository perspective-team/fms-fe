import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // shortcut: packages/db needs a live Postgres and is deleted in Phase 6C (Task 7)
    projects: ['packages/domain', 'packages/shared', 'apps/*'],
  },
})
