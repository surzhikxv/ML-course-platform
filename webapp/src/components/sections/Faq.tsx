import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { FAQ } from '../../lib/content'
import { Section } from '../Section'
import { SectionHeading } from '../ui'
import { Reveal } from '../Reveal'
import { cn } from '../../lib/cn'

function FaqRow({
  q,
  a,
  index,
  open,
  onToggle,
}: {
  q: string
  a: string
  index: number
  open: boolean
  onToggle: () => void
}) {
  const btnId = `faq-btn-${index}`
  const panelId = `faq-panel-${index}`

  return (
    <div
      className={cn(
        'rounded-card border bg-surface transition-colors',
        open ? 'border-accent/40' : 'border-border',
      )}
    >
      <h3>
        <button
          id={btnId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
        >
          <span className="flex items-center gap-3">
            <span className="font-mono text-xs text-accent-text/80">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className="text-[15px] font-medium text-text">{q}</span>
          </span>
          <motion.span
            aria-hidden
            animate={{ rotate: open ? 45 : 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="grid h-6 w-6 shrink-0 place-items-center text-accent-text"
          >
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
              <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </motion.span>
        </button>
      </h3>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="panel"
            id={panelId}
            role="region"
            aria-labelledby={btnId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <p className="px-5 pb-5 pl-[3.25rem] text-sm leading-relaxed text-muted">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <Section id="faq" labelledBy="faq-title">
      <div className="content-wrap max-w-3xl">
        <SectionHeading eyebrow={FAQ.eyebrow} title={FAQ.title} titleId="faq-title" />

        <Reveal className="mt-10 flex flex-col gap-3">
          {FAQ.items.map((item, i) => (
            <FaqRow
              key={item.q}
              index={i}
              q={item.q}
              a={item.a}
              open={openIndex === i}
              onToggle={() => setOpenIndex((cur) => (cur === i ? null : i))}
            />
          ))}
        </Reveal>
      </div>
    </Section>
  )
}
