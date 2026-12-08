import { content } from "../data/content";
import { CheckIcon } from "./ui/Icons";
import { Reveal, Stagger, StaggerItem } from "./ui/Reveal";
import { SectionHeading } from "./ui/SectionHeading";

export function Credentials() {
  return (
    <section id="credentials" className="section border-t border-line">
      <div className="container-page">
        <SectionHeading
          kicker={content.headings.credentials.kicker}
          title={
            <>
              {content.headings.credentials.title}
              <br />
              <span className="text-muted/75">
                {content.headings.credentials.titleMuted}
              </span>
            </>
          }
          description={content.headings.credentials.description}
        />

        <div className="mt-12 grid gap-6 lg:mt-16 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <article className="relative h-full overflow-hidden border border-line bg-surface/40 p-6 sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(114,47,55,0.35),transparent_68%)]"
              />
              <p className="mono-label text-[9px] text-rose">
                {content.credentialsUi.educationLabel}
              </p>

              <h3 className="mt-7 max-w-sm text-[1.6rem] font-medium leading-[1.2] tracking-[-0.04em] text-paper sm:text-[1.8rem]">
                {content.education.degree}
              </h3>
              <p className="mt-3 text-[13px] text-muted">
                {content.education.institution}
              </p>

              <div className="mt-10 flex items-end justify-between gap-6 border-t border-line pt-5">
                <div>
                  <p className="mono-label text-[8px] text-muted/60">
                    {content.credentialsUi.yearsLabel}
                  </p>
                  <p className="mt-1.5 font-mono text-sm text-paper/90">
                    {content.education.dates}
                  </p>
                </div>
                <div className="text-right">
                  <p className="mono-label text-[8px] text-muted/60">
                    {content.credentialsUi.cgpaLabel}
                  </p>
                  <p className="mt-1.5 font-mono text-2xl text-paper">
                    {content.education.score.replace("CGPA ", "")}
                  </p>
                </div>
              </div>
            </article>
          </Reveal>

          <Stagger className="border-t border-line">
            {content.certifications.map((certification, index) => (
              <StaggerItem
                key={certification}
                className="group flex items-center gap-4 border-b border-line px-2 py-4 transition-colors duration-300 hover:bg-surface/50 sm:gap-5 sm:px-3"
              >
                <span className="mono-label w-6 shrink-0 text-[9px] text-wine-bright">
                  0{index + 1}
                </span>
                <p className="text-[13px] leading-relaxed text-paper/85">
                  {certification}
                </p>
                <CheckIcon className="ml-auto h-4 w-4 shrink-0 text-muted/30 transition-colors duration-300 group-hover:text-rose" />
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  );
}
