import { content } from "../data/content";
import { Reveal } from "./ui/Reveal";
import { SectionHeading } from "./ui/SectionHeading";

export function Experience() {
  return (
    <section id="experience" className="section border-t border-line">
      <div className="container-page">
        <SectionHeading
          kicker={content.headings.experience.kicker}
          title={
            <>
              {content.headings.experience.title}
              <br />
              <span className="text-muted/75">
                {content.headings.experience.titleMuted}
              </span>
            </>
          }
          description={content.headings.experience.description}
        />

        <ol className="mt-14 lg:mt-16">
          {content.experience.map((job, index) => (
            <li
              key={job.company}
              className="relative border-t border-line py-10 first:border-t-0 first:pt-0 lg:py-12"
            >
              <div className="grid gap-8 sm:grid-cols-[210px_1fr] sm:gap-12 lg:grid-cols-[270px_1fr] lg:gap-16">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="mono-label text-[9px] text-wine-bright">
                      {job.dates}
                    </span>
                    {job.current ? (
                      <span className="inline-flex items-center gap-1.5 border border-wine-bright/35 bg-wine/15 px-2 py-1 font-mono text-[8px] uppercase tracking-[0.16em] text-rose">
                        <span className="h-1 w-1 animate-pulse-dot rounded-full bg-rose" />
                        {content.experienceUi.currentLabel}
                      </span>
                    ) : null}
                  </div>

                  <h3 className="mt-4 text-2xl font-medium tracking-[-0.035em] text-paper sm:text-[1.7rem]">
                    {job.company}
                  </h3>
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-label text-muted">
                    {job.role}
                  </p>

                  {"stats" in job && job.stats ? (
                    <div className="mt-6 flex gap-8 border-t border-line pt-5">
                      {job.stats.map((stat) => (
                        <div key={stat.label}>
                          <p className="font-mono text-2xl tracking-tight text-paper">
                            {stat.value}
                            <span className="text-wine-bright">
                              {stat.suffix}
                            </span>
                          </p>
                          <p className="mt-1 max-w-[86px] font-mono text-[8px] uppercase leading-relaxed tracking-[0.12em] text-muted/70">
                            {stat.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <p className="mt-6 hidden font-mono text-[9px] uppercase tracking-[0.16em] text-muted/40 lg:block">
                    0{index + 1} / 0{content.experience.length}
                  </p>
                </div>

                <Reveal delay={index * 0.06}>
                  <ul className="space-y-4">
                    {job.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="flex gap-3.5 text-[13.5px] leading-[1.75] text-muted"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-[0.62rem] h-px w-4 shrink-0 bg-wine-bright/70"
                        />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
