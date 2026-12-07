import { lazy, Suspense } from "react";
import { content } from "../data/content";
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
            kicker="Showcase — 04"
            title={
              <>
                Skills<span className="text-wine-bright">.</span>
              </>
            }
            description="The tools behind the pipelines — from the first commit to the 3 AM alert. Spin the gallery, or read the full stack below."
          />
          <Reveal delay={0.1} className="shrink-0">
            <div className="flex items-center gap-3 border-t border-line pt-4 lg:border-t-0 lg:pt-0">
              <span className="mono-label text-[9px] text-muted/60">
                31 tools
              </span>
              <span aria-hidden="true" className="h-px w-6 bg-wine-bright/60" />
              <span className="mono-label text-[9px] text-rose">
                7 groups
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
              <p className="mono-label text-[9px] text-rose">
                Full stack — by group
              </p>
              <p className="mono-label hidden text-[9px] text-muted/60 sm:block">
                {content.skills.reduce(
                  (total, group) => total + group.items.length,
                  0,
                )}{" "}
                entries
              </p>
            </div>
            <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
              {content.skills.map((group) => (
                <div key={group.category} className="h-full bg-ink p-5 sm:p-6">
                  <h3 className="font-mono text-[10px] uppercase tracking-label text-paper">
                    {group.category}
                  </h3>
                  <ul className="mt-3.5 flex flex-wrap gap-x-3 gap-y-1.5">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-1.5 font-mono text-[10px] leading-relaxed text-muted"
                      >
                        <span
                          aria-hidden="true"
                          className="h-0.5 w-0.5 shrink-0 bg-wine-bright/60"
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
