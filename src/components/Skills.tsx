import { lazy, Suspense } from "react";
import { content, showcaseTools } from "../data/content";
import { Reveal } from "./ui/Reveal";
import { SectionHeading } from "./ui/SectionHeading";

const SkillsGallery = lazy(() => import("./SkillsGallery"));

function GallerySkeleton() {
  return (
    <div>
      <div className="relative flex h-[400px] items-center justify-center sm:h-[520px] lg:h-[560px]">
        <div className="sphere-skeleton h-[62%] w-[62%] rounded-full" />
        <span className="mono-label absolute bottom-4 text-[9px] text-muted/60">
          LOADING 3D GALLERY
        </span>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
        <div className="h-3 w-44 animate-pulse bg-white/[0.05]" />
        <div className="h-6 w-16 animate-pulse border border-line bg-white/[0.02]" />
      </div>
      <div className="mt-4 h-[74px] animate-pulse border border-line bg-white/[0.02]" />
    </div>
  );
}

export function Skills() {
  return (
    <section id="skills" className="section border-t border-line">
      <div className="container-page">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeading
            kicker={content.headings.skills.kicker}
            title={
              <>
                {content.headings.skills.title}
                <span className="text-wine-bright">.</span>
              </>
            }
            description={content.headings.skills.description}
          />
          <Reveal delay={0.1} className="shrink-0">
            <div className="flex items-center gap-3 border-t border-line pt-4 lg:border-t-0 lg:pt-0">
              <span className="mono-label text-[10px] text-muted/70">
                {showcaseTools.length} {content.skillsUi.toolsLabel}
              </span>
              <span aria-hidden="true" className="h-px w-6 bg-wine-bright/60" />
              <span className="mono-label text-[10px] text-rose">
                {content.skills.length} {content.skillsUi.groupsLabel}
              </span>
            </div>
          </Reveal>
        </div>

        <Reveal className="mt-10 lg:mt-12">
          <Suspense fallback={<GallerySkeleton />}>
            <SkillsGallery />
          </Suspense>
        </Reveal>

        <Reveal className="mt-16 lg:mt-20">
          <div className="border-t border-line">
            <div className="flex items-center justify-between py-4">
              <p className="mono-label text-[12px] text-rose">
                {content.skillsUi.listTitle}
              </p>
              <p className="mono-label hidden text-[10px] text-muted/60 sm:block">
                {content.skills.reduce(
                  (total, group) => total + group.items.length,
                  0,
                )}{" "}
                {content.skillsUi.entriesLabel}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
              {content.skills.map((group) => (
                <div key={group.category} className="h-full bg-ink p-6 sm:p-7">
                  <h3 className="font-mono text-[14px] uppercase tracking-label text-paper sm:text-[15px]">
                    {group.category}
                  </h3>
                  <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2.5">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2 font-mono text-[15px] leading-relaxed text-muted sm:text-[16px]"
                      >
                        <span
                          aria-hidden="true"
                          className="h-1 w-1 shrink-0 bg-wine-bright/60"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div aria-hidden="true" className="hidden bg-ink sm:block lg:hidden" />
              <div
                aria-hidden="true"
                className="hidden bg-ink lg:col-span-2 lg:block"
              />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
