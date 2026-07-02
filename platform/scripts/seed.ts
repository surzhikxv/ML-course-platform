import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import bcrypt from 'bcryptjs'
import { importCourse } from '../src/lib/import'
import { prisma } from '../src/lib/db'

/** Путь к course.md: env COURSE_MD_PATH (в контейнере) или ../course.md (локально). */
function courseMdPath(): string {
  return process.env.COURSE_MD_PATH ?? join(process.cwd(), '..', 'course.md')
}

async function upsertUser(email: string, name: string, password: string, role: 'ADMIN' | 'STUDENT') {
  const passwordHash = await bcrypt.hash(password, 10)
  return prisma.user.upsert({
    where: { email },
    create: { email, name, passwordHash, role, isActive: true },
    update: { name, role },
  })
}

async function main() {
  const md = readFileSync(courseMdPath(), 'utf8')
  const res = await importCourse(md)
  console.log(`✓ Контент: ${res.modules} модулей, ${res.topics} тем.`)

  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@mlcourse.local'
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'admin12345'
  await upsertUser(adminEmail, 'Администратор', adminPassword, 'ADMIN')
  console.log(`✓ Админ: ${adminEmail}`)

  // Демо-ученики — только когда SEED_DEMO=true (не на проде).
  if (process.env.SEED_DEMO === 'true') {
    const anna = await upsertUser('anna@demo.local', 'Анна Демо', 'student123', 'STUDENT')
    const boris = await upsertUser('boris@demo.local', 'Борис Демо', 'student123', 'STUDENT')
    const topics = await prisma.topic.findMany({ orderBy: { order: 'asc' } })
    const mark = async (userId: string, upto: number) => {
      for (const t of topics.filter((x) => x.order <= upto)) {
        await prisma.checkpointCompletion.upsert({
          where: { userId_topicId: { userId, topicId: t.id } },
          create: { userId, topicId: t.id },
          update: {},
        })
      }
    }
    await mark(anna.id, 8)
    await mark(boris.id, 3)
    console.log('✓ Демо-ученики: anna@demo.local, boris@demo.local (пароль student123)')
  } else {
    console.log('• Демо-ученики пропущены (SEED_DEMO≠true).')
  }
}

main()
  .catch((e) => {
    console.error('✗ Seed упал:', e.message)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
