import { prisma } from './db'
import { parseCourse } from './course-parser'

/**
 * Парсит course.md и делает upsert Module/Topic по slug. Идемпотентно —
 * повторный вызов перезаписывает контент данными из course.md.
 */
export async function importCourse(markdown: string): Promise<{ modules: number; topics: number }> {
  const modules = parseCourse(markdown)
  let topicCount = 0
  for (const m of modules) {
    const mod = await prisma.module.upsert({
      where: { slug: m.slug },
      create: {
        order: m.order,
        slug: m.slug,
        title: m.title,
        weeks: m.weeks,
        goal: m.goal,
        artifact: m.artifact,
        intro: m.intro,
        aiNote: m.aiNote,
      },
      update: {
        order: m.order,
        title: m.title,
        weeks: m.weeks,
        goal: m.goal,
        artifact: m.artifact,
        intro: m.intro,
        aiNote: m.aiNote,
      },
    })
    for (const t of m.topics) {
      await prisma.topic.upsert({
        where: { slug: t.slug },
        create: {
          moduleId: mod.id,
          order: t.order,
          slug: t.slug,
          title: t.title,
          weeks: t.weeks,
          theme: t.theme,
          resources: t.resources,
          practice: t.practice,
          checkpointText: t.checkpointText,
        },
        update: {
          moduleId: mod.id,
          order: t.order,
          title: t.title,
          weeks: t.weeks,
          theme: t.theme,
          resources: t.resources,
          practice: t.practice,
          checkpointText: t.checkpointText,
        },
      })
      topicCount++
    }
  }
  return { modules: modules.length, topics: topicCount }
}
