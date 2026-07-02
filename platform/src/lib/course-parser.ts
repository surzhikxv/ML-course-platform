export type ParsedResource = { label: string; url: string }

export type ParsedTopic = {
  order: number
  slug: string
  title: string
  weeks: string
  theme: string
  resources: ParsedResource[]
  practice: string
  checkpointText: string
}

export type ParsedModule = {
  order: number
  slug: string
  title: string
  weeks: string
  goal: string
  artifact: string
  intro: string | null
  aiNote: string | null
  topics: ParsedTopic[]
}

function splitH2Sections(md: string): { header: string; body: string[] }[] {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  let i = 0
  while (i < lines.length && !(lines[i].startsWith('# ') && !lines[i].startsWith('## '))) i++
  if (i >= lines.length) throw new Error('Не найден H1 (заголовок курса) в course.md')
  i++
  const sections: { header: string; body: string[] }[] = []
  const lead: string[] = []
  while (i < lines.length && !lines[i].startsWith('## ')) lead.push(lines[i++])
  sections.push({ header: '__lead__', body: lead })
  while (i < lines.length) {
    const header = lines[i].slice(3).trim()
    i++
    const body: string[] = []
    while (i < lines.length && !lines[i].startsWith('## ')) body.push(lines[i++])
    sections.push({ header, body })
  }
  return sections
}

/** Артефакты из таблицы «Карта курса»: строки `| N | Модуль | Недели | Цель | Артефакт |`. */
function parseMapTable(body: string[]): Map<number, { weeks: string; artifact: string; title: string }> {
  const map = new Map<number, { weeks: string; artifact: string; title: string }>()
  for (const line of body) {
    if (!line.trim().startsWith('|')) continue
    const cells = line.split('|').slice(1, -1).map((c) => c.trim())
    if (cells.length < 5) continue
    const num = Number(cells[0])
    if (!Number.isInteger(num)) continue
    map.set(num, { title: cells[1], weeks: cells[2], artifact: cells[4] })
  }
  return map
}

function extractResources(line: string): ParsedResource[] {
  const out: ParsedResource[] = []
  const re = /\[([^\]]+)\]\(([^)]+)\)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(line)) !== null) out.push({ label: m[1].trim(), url: m[2].trim() })
  return out
}

/** Значение поля `- **Label:** value`. */
function fieldValue(line: string, label: string): string | null {
  const prefix = `- **${label}:**`
  if (!line.startsWith(prefix)) return null
  return line.slice(prefix.length).trim()
}

function checkpointValue(line: string): string | null {
  const m = line.match(/^- \[[ xX]\] \*\*Чекпоинт:\*\*\s*(.*)$/)
  return m ? m[1].trim() : null
}

function parseTopics(bodyLines: string[]): ParsedTopic[] {
  const topics: ParsedTopic[] = []
  let cur: { num: number; title: string; lines: string[] } | null = null

  const flush = () => {
    if (!cur) return
    let theme = ''
    let practice = ''
    let checkpointText = ''
    let resources: ParsedResource[] = []
    for (const l of cur.lines) {
      const t = fieldValue(l, 'Тема')
      if (t !== null) { theme = t; continue }
      const r = fieldValue(l, 'Ресурсы')
      if (r !== null) { resources = extractResources(r); continue }
      const p = fieldValue(l, 'Практика')
      if (p !== null) { practice = p; continue }
      const c = checkpointValue(l)
      if (c !== null) { checkpointText = c; continue }
    }
    if (!theme) throw new Error(`Неделя ${cur.num}: нет «Тема»`)
    if (!practice) throw new Error(`Неделя ${cur.num}: нет «Практика»`)
    if (!checkpointText) throw new Error(`Неделя ${cur.num}: нет «Чекпоинт»`)
    topics.push({
      order: cur.num,
      slug: `week-${cur.num}`,
      title: cur.title,
      weeks: String(cur.num),
      theme,
      resources,
      practice,
      checkpointText,
    })
    cur = null
  }

  for (const line of bodyLines) {
    const wk = line.match(/^### Неделя (\d+)\s*·\s*(.+)$/)
    if (wk) {
      flush()
      cur = { num: Number(wk[1]), title: wk[2].trim(), lines: [] }
      continue
    }
    if (cur) cur.lines.push(line)
  }
  flush()
  return topics
}

export function parseCourse(markdown: string): ParsedModule[] {
  const sections = splitH2Sections(markdown)
  const mapSec = sections.find((s) => s.header === 'Карта курса')
  const mapTable = mapSec ? parseMapTable(mapSec.body) : new Map()

  const modules: ParsedModule[] = []
  for (const s of sections) {
    const hm = s.header.match(/^Модуль (\d+)\s*·\s*(.+)$/)
    if (!hm) continue
    const order = Number(hm[1])
    const title = hm[2].trim()

    // meta line: `**Цель:** … · **Недели:** …`
    const goalLine = s.body.find((l) => l.startsWith('**Цель:**')) ?? ''
    const goalMatch = goalLine.match(/^\*\*Цель:\*\*\s*(.*?)(?:\s*·\s*\*\*Недели:\*\*\s*(.*))?$/)
    const goal = (goalMatch?.[1] ?? '').replace(/\s*·\s*$/, '').trim()
    const weeksRaw = goalMatch?.[2] ?? mapTable.get(order)?.weeks ?? ''
    const weeks = weeksRaw.replace(/\s*\(.*\)\s*$/, '').trim() || (mapTable.get(order)?.weeks ?? '')

    const aiLine = s.body.find((l) => l.startsWith('**AI-ассистент:**'))
    const aiNote = aiLine ? aiLine.replace('**AI-ассистент:**', '').trim() : null

    // intro: проза между строкой AI и первой `### Неделя`
    const firstWeekIdx = s.body.findIndex((l) => l.startsWith('### Неделя '))
    const aiIdx = aiLine ? s.body.indexOf(aiLine) : -1
    const introLines =
      firstWeekIdx > -1 && aiIdx > -1
        ? s.body.slice(aiIdx + 1, firstWeekIdx).filter((l) => l.trim().length > 0)
        : []
    const intro = introLines.length ? introLines.join('\n').trim() : null

    const topics = parseTopics(firstWeekIdx > -1 ? s.body.slice(firstWeekIdx) : [])
    const artifact = mapTable.get(order)?.artifact ?? ''

    modules.push({ order, slug: `module-${order}`, title, weeks, goal, artifact, intro, aiNote, topics })
  }

  // --- инварианты ---
  modules.sort((a, b) => a.order - b.order)
  if (modules.length !== 12) throw new Error(`Ожидалось 12 модулей, найдено ${modules.length}`)
  modules.forEach((m, i) => {
    if (m.order !== i) throw new Error(`Модули идут не подряд от 0: сбой на «${m.title}»`)
    if (!m.goal) throw new Error(`Модуль ${m.order}: пустая цель`)
    if (!m.artifact) throw new Error(`Модуль ${m.order}: не найден артефакт в «Карте курса»`)
  })
  const topics = modules.flatMap((m) => m.topics)
  if (topics.length !== 72) throw new Error(`Ожидалось 72 темы, найдено ${topics.length}`)
  const cps = topics.filter((t) => t.checkpointText.trim().length > 0)
  if (cps.length !== 72) throw new Error(`Ожидалось 72 чекпоинта, найдено ${cps.length}`)
  const weeks = topics.map((t) => t.order).sort((a, b) => a - b)
  const expected = Array.from({ length: 72 }, (_, i) => i + 1)
  if (weeks.length !== 72 || weeks.some((w, i) => w !== expected[i]))
    throw new Error(`Ожидались недели 1–72 по одному разу, получено: ${weeks.join(',')}`)

  return modules
}
