import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

/** Мини-парсер .env (без зависимостей): KEY=value / KEY="value". */
function loadEnv(): Record<string, string> {
  const env: Record<string, string> = {}
  try {
    for (const line of readFileSync('.env', 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (!m) continue
      env[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  } catch {
    /* .env отсутствует — интеграционные тесты будут пропущены/упадут явно */
  }
  return env
}

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/__tests__/**/*.test.ts'],
    fileParallelism: false,
    env: loadEnv(),
  },
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
})
