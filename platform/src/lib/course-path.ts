import { existsSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Путь к course.md. Порядок кандидатов (берётся первый существующий):
 *   1. process.env.COURSE_MD_PATH — явное переопределение;
 *   2. `${cwd}/course.md` — Docker-образ: файл лежит в /app/course.md (WORKDIR /app);
 *   3. `${cwd}/../course.md` — локально приложение в platform/, файл в корне репозитория.
 *
 * Если ни один не найден — возвращаем последний кандидат, чтобы readFileSync дал
 * понятный ENOENT (в целевых окружениях файл гарантированно есть).
 */
export function resolveCourseMdPath(): string {
  const cwd = process.cwd()
  const candidates = [
    process.env.COURSE_MD_PATH,
    join(cwd, 'course.md'),
    join(cwd, '..', 'course.md'),
  ].filter((p): p is string => typeof p === 'string' && p.length > 0)

  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate
  }
  return candidates[candidates.length - 1]
}
