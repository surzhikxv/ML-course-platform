import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { importCourse } from '../src/lib/import'
import { prisma } from '../src/lib/db'

/** Путь к course.md: env COURSE_MD_PATH (в контейнере) или ../course.md (локально). */
function courseMdPath(): string {
  return process.env.COURSE_MD_PATH ?? join(process.cwd(), '..', 'course.md')
}

async function main() {
  const md = readFileSync(courseMdPath(), 'utf8')
  const res = await importCourse(md)
  console.log(`✓ Импортировано из course.md: ${res.modules} модулей, ${res.topics} тем.`)
}

main()
  .catch((e) => {
    console.error('✗ Импорт упал:', e.message)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
