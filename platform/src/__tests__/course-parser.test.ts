import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'
import { parseCourse } from '@/lib/course-parser'

const md = readFileSync(join(process.cwd(), '..', 'course.md'), 'utf8')

describe('parseCourse', () => {
  const modules = parseCourse(md)

  it('parses exactly 12 modules ordered 0..11', () => {
    expect(modules).toHaveLength(12)
    expect(modules.map((m) => m.order)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  })

  it('parses exactly 72 topics across modules', () => {
    const topics = modules.flatMap((m) => m.topics)
    expect(topics).toHaveLength(72)
  })

  it('every topic has a non-empty checkpoint (72 total)', () => {
    const cps = modules.flatMap((m) => m.topics).filter((t) => t.checkpointText.trim().length > 0)
    expect(cps).toHaveLength(72)
  })

  it('weeks are 1..72 each once', () => {
    const weeks = modules.flatMap((m) => m.topics.map((t) => t.order)).sort((a, b) => a - b)
    expect(weeks).toEqual(Array.from({ length: 72 }, (_, i) => i + 1))
  })

  it('module 0 has slug module-0 and title, artifact, goal', () => {
    const m0 = modules[0]
    expect(m0.slug).toBe('module-0')
    expect(m0.title).toBe('Старт и система обучения')
    expect(m0.artifact).toBe('learning-репозиторий')
    expect(m0.goal.length).toBeGreaterThan(5)
  })

  it('topic week-1 has slug, theme, resources and practice', () => {
    const t1 = modules.flatMap((m) => m.topics).find((t) => t.order === 1)!
    expect(t1.slug).toBe('week-1')
    expect(t1.title).toContain('Окружение')
    expect(t1.theme.length).toBeGreaterThan(5)
    expect(t1.resources.length).toBeGreaterThan(0)
    expect(t1.resources[0]).toHaveProperty('url')
    expect(t1.practice.length).toBeGreaterThan(5)
  })

  it('throws on wrong module count', () => {
    expect(() => parseCourse('# X\n\n## Модуль 0 · A\n\n**Цель:** g · **Недели:** 1\n')).toThrow(/12 модул/)
  })
})
