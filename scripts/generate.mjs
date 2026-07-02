#!/usr/bin/env node
// Генерация страниц сайта из course.md.
//
// course.md — ЕДИНСТВЕННЫЙ источник правды. Скрипт копирует его текст, ссылки и
// структуру дословно и делает лишь две трансформации:
//   1) строку чекпоинта `- [ ] **Чекпоинт:** …` → компонент <Checkpoint week={N}>;
//   2) вставляет индикатор <Progress range={[…]} …/> вверху страниц модулей и главной.
// Все выходные файлы (src/content/docs/**, src/generated/**) — производные и в .gitignore.

import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'course.md');
const DOCS_DIR = join(ROOT, 'src', 'content', 'docs');
const MODULES_DIR = join(DOCS_DIR, 'modules');
const GENERATED_DIR = join(ROOT, 'src', 'generated');

// --- утилиты ---------------------------------------------------------------

/** Экранирует символы, которые MDX трактует как JSX, вне inline-code-спанов.
 *  На текущем course.md это no-op (символов {, }, < нет); защита на случай правок. */
function escapeMdx(line) {
  const parts = line.split('`');
  const balanced = parts.length % 2 === 1; // нечётное число кусков ⇒ парные бэктики
  return parts
    .map((part, i) => {
      const outsideCode = !balanced || i % 2 === 0;
      if (!outsideCode) return part;
      return part.replace(/{/g, '&#123;').replace(/}/g, '&#125;').replace(/</g, '&lt;');
    })
    .join('`');
}

/** YAML-строка в двойных кавычках для frontmatter title. */
function yamlString(s) {
  return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
}

/** Относительный префикс от MDX-файла (docs/<relPath>) до src/components/. */
function componentsPrefix(relPath) {
  const subdirs = relPath.split('/').length - 1; // docs/index.mdx → 0, docs/modules/x → 1
  return '../'.repeat(2 + subdirs) + 'components/';
}

/** Собирает и пишет MDX-страницу. */
function writePage(relPath, title, { imports = [], top = null, bodyLines }) {
  const prefix = componentsPrefix(relPath);
  const importLines = imports.map((name) => `import ${name} from '${prefix}${name}.astro';`);

  // bodyLines приходят уже экранированными там, где это нужно (исходные строки);
  // здесь не экранируем, чтобы не тронуть внедрённый JSX (<Checkpoint>, <Progress>).
  const body = bodyLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n') // не больше одной пустой строки подряд
    .trim();

  const out = ['---', `title: ${yamlString(title)}`, '---'];
  if (importLines.length) out.push(importLines.join('\n'));
  if (top) out.push('', top);
  out.push('', body, '');

  const full = join(DOCS_DIR, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, out.join('\n'), 'utf8');
}

// --- парсинг course.md -----------------------------------------------------

const raw = readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');
const lines = raw.split('\n');

let idx = 0;
while (idx < lines.length && !(lines[idx].startsWith('# ') && !lines[idx].startsWith('## '))) idx++;
if (idx >= lines.length) throw new Error('Не найден H1 (заголовок курса) в course.md');
const courseTitle = lines[idx].slice(2).trim();
idx++;

// вводный блок: всё до первого «## »
const leadLines = [];
while (idx < lines.length && !lines[idx].startsWith('## ')) leadLines.push(lines[idx++]);

// секции второго уровня
const sections = [];
while (idx < lines.length) {
  const header = lines[idx].slice(3).trim();
  idx++;
  const bodyLines = [];
  while (idx < lines.length && !lines[idx].startsWith('## ')) bodyLines.push(lines[idx++]);
  sections.push({ header, bodyLines });
}

let mapSection, rulesSection, aiSection, appendixSection;
const modules = [];
for (const s of sections) {
  if (s.header === 'Карта курса') mapSection = s;
  else if (s.header === 'Правила курса') rulesSection = s;
  else if (s.header === 'Как работать с AI-ассистентом') aiSection = s;
  else if (s.header === 'Приложение') appendixSection = s;
  else if (s.header.startsWith('Модуль ')) {
    const m = s.header.match(/^Модуль (\d+)\b/);
    if (!m) throw new Error(`Не разобрать номер модуля: «${s.header}»`);
    modules.push({ num: Number(m[1]), title: s.header, bodyLines: s.bodyLines });
  } else {
    throw new Error(`Неизвестная секция «## ${s.header}» — некуда положить`);
  }
}

for (const [name, sec] of [
  ['Карта курса', mapSection],
  ['Правила курса', rulesSection],
  ['Как работать с AI-ассистентом', aiSection],
  ['Приложение', appendixSection],
]) {
  if (!sec) throw new Error(`В course.md не найдена секция «## ${name}»`);
}

/** Преобразует тело модуля: чекпоинты → <Checkpoint>, собирает номера недель. */
function processModule(bodyLines) {
  const weeks = [];
  const out = [];
  let currentWeek = null;
  for (const line of bodyLines) {
    const wk = line.match(/^### Неделя (\d+)\b/);
    if (wk) {
      currentWeek = Number(wk[1]);
      weeks.push(currentWeek);
      out.push(escapeMdx(line));
      continue;
    }
    const cp = line.match(/^- \[ \] (.*)$/);
    if (cp) {
      if (currentWeek == null) throw new Error(`Чекпоинт вне недели: ${line}`);
      if (out.length && out[out.length - 1].trim() !== '') out.push('');
      out.push(`<Checkpoint week={${currentWeek}}>${escapeMdx(cp[1])}</Checkpoint>`);
      out.push('');
      continue;
    }
    out.push(escapeMdx(line));
  }
  return { weeks, out };
}

// --- инварианты ------------------------------------------------------------

if (modules.length !== 12) throw new Error(`Ожидалось 12 модулей, найдено ${modules.length}`);
modules.sort((a, b) => a.num - b.num);
modules.forEach((m, i) => {
  if (m.num !== i) throw new Error(`Модули идут не подряд от 0: сбой на «${m.title}»`);
});

let totalCheckpoints = 0;
const allWeeks = [];
for (const m of modules) {
  const { weeks, out } = processModule(m.bodyLines);
  m.weeks = weeks;
  m.processed = out;
  const cpCount = out.filter((l) => l.startsWith('<Checkpoint ')).length;
  if (cpCount !== weeks.length) {
    throw new Error(`Модуль ${m.num}: недель ${weeks.length}, чекпоинтов ${cpCount} — не совпало`);
  }
  const start = Math.min(...weeks);
  const end = Math.max(...weeks);
  if (end - start + 1 !== weeks.length) {
    throw new Error(`Модуль ${m.num}: недели не образуют непрерывный диапазон ${start}–${end}`);
  }
  m.range = [start, end];
  totalCheckpoints += cpCount;
  allWeeks.push(...weeks);
}

allWeeks.sort((a, b) => a - b);
const expectedWeeks = Array.from({ length: 72 }, (_, i) => i + 1);
if (allWeeks.length !== 72 || allWeeks.some((w, i) => w !== expectedWeeks[i])) {
  throw new Error(`Ожидались недели 1–72 по одному разу, получено: ${allWeeks.join(',')}`);
}
if (totalCheckpoints !== 72) throw new Error(`Ожидалось 72 чекпоинта, найдено ${totalCheckpoints}`);

// --- запись файлов ---------------------------------------------------------

rmSync(DOCS_DIR, { recursive: true, force: true });
rmSync(GENERATED_DIR, { recursive: true, force: true });
mkdirSync(MODULES_DIR, { recursive: true });
mkdirSync(GENERATED_DIR, { recursive: true });

// Главная: вводный блок + «Карта курса» + общий прогресс
const homeBody = leadLines.map(escapeMdx);
if (homeBody.length && homeBody[homeBody.length - 1].trim() !== '') homeBody.push('');
homeBody.push(escapeMdx('## Карта курса'), ...mapSection.bodyLines.map(escapeMdx));
writePage('index.mdx', courseTitle, {
  imports: ['Progress'],
  top: '<Progress range={[1, 72]} label="Общий прогресс курса" />',
  bodyLines: homeBody,
});

writePage('rules.mdx', rulesSection.header, { bodyLines: rulesSection.bodyLines.map(escapeMdx) });
writePage('ai-assistant.mdx', aiSection.header, { bodyLines: aiSection.bodyLines.map(escapeMdx) });
writePage('appendix.mdx', appendixSection.header, { bodyLines: appendixSection.bodyLines.map(escapeMdx) });

for (const m of modules) {
  writePage(`modules/module-${m.num}.mdx`, m.title, {
    imports: ['Progress', 'Checkpoint'],
    top: `<Progress range={[${m.range[0]}, ${m.range[1]}]} label="Прогресс модуля" />`,
    bodyLines: m.processed,
  });
}

// Сайдбар (импортируется в astro.config.mjs)
const sidebar = [
  {
    label: 'Курс',
    items: [
      { label: 'Введение', link: '/' },
      { label: rulesSection.header, slug: 'rules' },
      { label: aiSection.header, slug: 'ai-assistant' },
    ],
  },
  {
    label: 'Модули',
    items: modules.map((m) => ({ label: m.title, slug: `modules/module-${m.num}` })),
  },
  {
    label: 'Справка',
    items: [{ label: appendixSection.header, slug: 'appendix' }],
  },
];
writeFileSync(
  join(GENERATED_DIR, 'sidebar.js'),
  `// АВТОГЕНЕРАЦИЯ из course.md — не редактировать вручную.\nexport const sidebar = ${JSON.stringify(sidebar, null, 2)};\n`,
  'utf8'
);

console.log(
  `✓ Сгенерировано из course.md: ${modules.length} модулей, ${allWeeks.length} недель, ` +
    `${totalCheckpoints} чекпоинтов, ${4 + modules.length} страниц.`
);
