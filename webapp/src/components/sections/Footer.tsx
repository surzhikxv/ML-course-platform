import { FOOTER } from '../../lib/content'

export function Footer() {
  return (
    <footer className="relative border-t border-border">
      <div className="content-wrap flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-text">
            <span className="text-accent-text">ml</span>-инженер с нуля
          </p>
          <p className="mt-1 text-[13px] text-muted">{FOOTER.tagline}</p>
        </div>

        <nav aria-label="Ссылки в подвале" className="flex flex-wrap gap-x-5 gap-y-2">
          {FOOTER.links.map((l) =>
            l.external ? (
              <a
                key={l.label}
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[13px] text-muted transition-colors hover:text-accent-text"
              >
                {l.label}
              </a>
            ) : (
              <a
                key={l.label}
                href={l.href}
                className="text-[13px] text-muted transition-colors hover:text-accent-text"
              >
                {l.label}
              </a>
            ),
          )}
        </nav>
      </div>

      <div className="border-t border-border/60">
        <div className="content-wrap py-5">
          <p className="text-[12px] text-muted/80">{FOOTER.built}</p>
        </div>
      </div>
    </footer>
  )
}
