import { content } from "../data/content";
import { ArrowUpRight, GitHubIcon } from "./ui/Icons";
import { Reveal, Stagger, StaggerItem } from "./ui/Reveal";
import { SectionHeading } from "./ui/SectionHeading";

export function Projects() {
  const { incident, projects } = content;

  return (
    <section id="projects" className="section border-t border-line">
      <div className="container-page">
        <SectionHeading
          kicker={content.headings.projects.kicker}
          title={
            <>
              {content.headings.projects.title}
              <br />
              <span className="text-muted/75">
                {content.headings.projects.titleMuted}
              </span>
            </>
          }
          description={content.headings.projects.description}
        />

        <Reveal className="mt-12 lg:mt-16">
          <article className="relative overflow-hidden border border-wine-bright/30 bg-surface/40">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(760px_320px_at_8%_0%,rgba(114,47,55,0.3),transparent_70%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-rose/60 to-transparent"
            />

            <div className="relative p-6 sm:p-9 lg:p-11">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="mono-label flex items-center gap-2.5 text-[9px] text-rose">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose" />
                  {content.projectsUi.featuredLabel}
                </p>
                <p className="mono-label text-[9px] text-muted/60">
                  {content.projectsUi.featuredMeta}
                </p>
              </div>

              <h3 className="mt-6 max-w-3xl text-[clamp(1.6rem,3.2vw,2.5rem)] font-medium leading-[1.15] tracking-[-0.04em] text-paper">
                {incident.title}
              </h3>

              <div className="mt-8 grid gap-px bg-line md:grid-cols-3">
                {incident.steps.map((step) => (
                  <div key={step.number} className="bg-ink/75 p-5 sm:p-6">
                    <p className="mono-label text-[9px] text-wine-bright">
                      {step.number}
                    </p>
                    <h4 className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-paper">
                      {step.title}
                    </h4>
                    <p className="mt-3 text-[12.5px] leading-[1.8] text-muted">
                      {step.body}
                    </p>
                  </div>
                ))}
              </div>

              <blockquote className="mt-7 border-l-2 border-wine-bright pl-4 font-mono text-[12px] leading-relaxed text-paper/90 sm:ml-1">
                “{incident.takeaway}”
              </blockquote>
            </div>
          </article>
        </Reveal>

        <Stagger className="mt-6 grid gap-6 lg:grid-cols-2">
          {projects.map((project, index) => (
            <StaggerItem key={project.id} className="h-full">
              <article className="project-card group flex h-full flex-col">
                <div className="flex items-start justify-between gap-4">
                  <span className="mono-label text-[9px] text-rose">
                    {content.projectsUi.projectLabel} 0{index + 1}
                  </span>
                  <span className="mono-label text-[9px] text-muted/50">
                    {project.diagram === "aws"
                      ? content.projectsUi.diagramLabels.aws
                      : content.projectsUi.diagramLabels.pipeline}
                  </span>
                </div>

                <h3 className="mt-7 text-[1.45rem] font-medium leading-[1.2] tracking-[-0.035em] text-paper sm:text-[1.6rem]">
                  {project.title}
                </h3>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">
                  {project.summary}
                </p>
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted/70">
                  {project.details}
                </p>

                <div className="mt-6 flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="mt-auto border-t border-line pt-5">
                  {project.github && project.github !== "#" ? (
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-label text-paper transition-colors hover:text-rose"
                    >
                      <GitHubIcon className="h-4 w-4" />
                      {content.projectsUi.viewRepositoryLabel}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-label text-muted/60">
                      <GitHubIcon className="h-4 w-4" />
                      {content.projectsUi.repositoryPendingLabel}
                    </span>
                  )}
                </div>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
