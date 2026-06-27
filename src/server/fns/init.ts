import { createServerFn } from '@tanstack/react-start'
import { runMigrations } from '../migrate'
import { seedDatabase } from '../seed'

let _initialized = false

export const initAppFn = createServerFn({ method: 'GET' }).handler(async () => {
  if (_initialized) return
  _initialized = true
  await runMigrations()
  await seedDatabase()
})
