import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { importCourse } from '../src/lib/import'
import { prisma } from '../src/lib/db'

async function main() {
  const md = readFileSync(join(process.cwd(), '..', 'course.md'), 'utf8')
  const res = await importCourse(md)
  console.log(`✓ Импортировано из course.md: ${res.modules} модулей, ${res.topics} тем.`)
}

main()
  .catch((e) => {
    console.error('✗ Импорт упал:', e.message)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
