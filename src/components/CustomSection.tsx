import type { ExtraSection } from "../data/content";
import { ArrowUpRight } from "./ui/Icons";
import { Reveal, Stagger, StaggerItem } from "./ui/Reveal";
import { SectionHeading } from "./ui/SectionHeading";

/**
 * Renders any section added to `content.extraSections`.
 * No component edits are needed to add or remove one.
 */
export function CustomSection({ section }: { section: ExtraSection }) {
  return (
    <section id={section.id} className="section border-t border-line">
      <div className="container-page">
        <SectionHeading
          kicker={section.kicker}
          title={
            <>
              {section.title}
              {section.titleMuted ? (
                <>
                  <br />
                  <span className="text-muted/75">{section.titleMuted}</span>
                </>
              ) : null}
            </>
          }
          description={section.description}
        />

        {section.paragraphs?.length ? (
          <Reveal className="mt-8 max-w-3xl space-y-4">
            {section.paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="text-[15px] leading-[1.85] text-muted"
              >
                {paragraph}
              </p>
            ))}
          </Reveal>
        ) : null}

        {section.items?.length ? (
          <Stagger className="mt-10 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
            {section.items.map((item) => (
              <StaggerItem
                key={item.title}
                className="group bg-ink p-6 transition-colors duration-300 hover:bg-surface/60 sm:p-7"
              >
                {item.meta ? (
                  <p className="mono-label text-[9px] text-rose">
                    {item.meta}
                  </p>
                ) : null}
                <h3 className="mt-3 text-lg font-medium tracking-[-0.02em] text-paper">
                  {item.title}
                </h3>
                {item.body ? (
                  <p className="mt-2 text-[13px] leading-relaxed text-muted">
                    {item.body}
                  </p>
                ) : null}
              </StaggerItem>
            ))}
          </Stagger>
        ) : null}

        {section.links?.length ? (
          <Reveal className="mt-8 flex flex-wrap gap-3">
            {section.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                {...(link.href.startsWith("http")
                  ? { target: "_blank", rel: "noreferrer" }
                  : {})}
                className="btn-ghost btn-sm"
              >
                {link.label}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ))}
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
