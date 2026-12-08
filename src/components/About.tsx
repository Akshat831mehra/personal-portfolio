import { content } from "../data/content";
import { Reveal, Stagger, StaggerItem } from "./ui/Reveal";
import { SectionHeading } from "./ui/SectionHeading";

export function About() {
  return (
    <section id="about" className="section border-t border-line">
      <div className="container-page">
        <div className="grid gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-20">
          <div>
            <SectionHeading
              kicker={content.headings.about.kicker}
              title={
                <>
                  {content.headings.about.title}
                  <br />
                  <span className="text-muted/75">
                    {content.headings.about.titleMuted}
                  </span>
                </>
              }
            />

            <Reveal delay={0.12} className="mt-10">
              <dl className="border-t border-line">
                {content.quickFacts.map((fact) => (
                  <div
                    key={fact.label}
                    className="grid grid-cols-[104px_1fr] gap-4 border-b border-line py-3.5"
                  >
                    <dt className="mono-label pt-0.5 text-[9px] text-muted/70">
                      {fact.label}
                    </dt>
                    <dd className="text-[13px] leading-relaxed text-paper/85">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          <div>
            <Reveal>
              <p className="max-w-2xl text-[clamp(1.35rem,2.15vw,1.85rem)] leading-[1.5] tracking-[-0.022em] text-paper/90">
                <span aria-hidden="true" className="text-wine-bright">
                  “
                </span>
                {content.about}
                <span aria-hidden="true" className="text-wine-bright">
                  ”
                </span>
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <p className="mt-6 max-w-2xl text-[14px] leading-[1.85] text-muted">
                {content.aboutLong}
              </p>
            </Reveal>

            <Stagger className="mt-10 grid gap-px bg-line sm:grid-cols-3">
              {content.workingStyle.map((item, index) => (
                <StaggerItem
                  key={item.title}
                  className="group bg-ink p-5 transition-colors duration-300 hover:bg-surface/60"
                >
                  <p className="mono-label text-[9px] text-wine-bright">
                    0{index + 1}
                  </p>
                  <h3 className="mt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-paper">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {item.description}
                  </p>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </div>
    </section>
  );
}
