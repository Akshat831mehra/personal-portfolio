import { motion } from "motion/react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { content, lifecycleNodes } from "../data/content";
import { ArrowRight, CheckIcon, CopyIcon, DownloadIcon } from "./ui/Icons";
import { Magnetic } from "./ui/Magnetic";
import { EASE, Stagger, StaggerItem } from "./ui/Reveal";

const HeroSphere = lazy(() => import("./HeroSphere"));

const heroHeadlineClass =
  "font-sans text-[clamp(2.65rem,7.4vw,5.25rem)] font-semibold leading-[0.95] tracking-[-0.055em] text-paper lg:text-[clamp(2.8rem,5.8vw,4rem)] xl:text-[clamp(2.65rem,7.4vw,5.25rem)]";

function HeroSkeleton() {
  return (
    <div className="w-full">
      <div className="relative mx-auto aspect-square w-[78vw] max-w-[430px] sm:w-[56vw] lg:w-full lg:max-w-none">
        <div className="sphere-skeleton absolute inset-[10%] rounded-full" />
      </div>
      <div className="mt-1 h-9 animate-pulse border-y border-line bg-white/[0.015]" />
      <div className="node-card mt-3 p-4 sm:p-5">
        <div className="grid">
          <div className="invisible pointer-events-none col-start-1 row-start-1 flex flex-col justify-center gap-2" aria-hidden="true">
            <p className="mono-label text-[9px] text-rose">
              09 STAGES — ONE CONTINUOUS LOOP
            </p>
            <p className="text-xs leading-relaxed text-muted">
              Hover, tap or select a stage to see the tools I use. SECURE sits
              in the middle of the loop because it belongs in every stage.
            </p>
          </div>
          {lifecycleNodes.map((node, index) => (
            <div
              key={`sizer-${node.label}`}
              className="invisible pointer-events-none col-start-1 row-start-1 flex flex-col gap-3"
              aria-hidden="true"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="mono-label text-[9px] text-rose">
                    {String(index + 1).padStart(2, "0")} / {node.center ? "SHIFT-LEFT" : "STAGE"}
                  </p>
                  <h3 className="mt-1.5 font-mono text-sm uppercase tracking-[0.14em] text-paper">
                    {node.label}
                  </h3>
                </div>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-line" />
              </div>
              <p className="text-xs leading-relaxed text-muted">{node.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {node.tools.map((tool) => (
                  <span key={tool} className="tag">{tool}</span>
                ))}
              </div>
            </div>
          ))}
          <div className="col-start-1 row-start-1 flex items-center justify-center">
            <span className="mono-label animate-pulse text-[9px] text-muted/60">
              {content.hero.loadingLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(content.command);
      setCopied(true);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="home" className="relative overflow-hidden pb-14 pt-7 sm:pt-10 lg:pb-20 lg:pt-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-[18%] top-[-22%] h-[720px] w-[720px] rounded-full bg-[radial-gradient(circle,rgba(114,47,55,0.24),transparent_66%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[30%] top-[36%] h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(114,47,55,0.1),transparent_70%)] blur-2xl"
      />

      <div className="container-page relative">
        <div className="grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 xl:gap-16">
          <div className="order-1 min-w-0">
            <Suspense fallback={<HeroSkeleton />}>
              <HeroSphere />
            </Suspense>
          </div>

          <Stagger className="order-2 min-w-0" delay={0.08}>
            <StaggerItem>
              <p className={heroHeadlineClass}>{content.name}</p>
            </StaggerItem>

            <StaggerItem>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-wine-bright opacity-50" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-wine-bright" />
                </span>
                <span className="mono-label text-rose">
                  {content.hero.role}
                </span>
                <span
                  aria-hidden="true"
                  className="h-px w-7 bg-wine-bright/60"
                />
                <span className="mono-label text-muted">
                  {content.hero.location}
                </span>
              </div>
            </StaggerItem>

            <StaggerItem>
              <h1 className={`mt-6 ${heroHeadlineClass}`}>
                {content.hero.headlineLead}
                <br className="hidden sm:block" /> {content.hero.headlineMiddle}{" "}
                <span className="text-gradient-wine">
                  {content.hero.headlineAccent}
                </span>
              </h1>
            </StaggerItem>

            <StaggerItem>
              <p className="mt-6 max-w-[48ch] text-[15px] leading-relaxed text-muted">
                {content.pitch}
              </p>
              <p className="mt-2.5 max-w-[48ch] text-[14px] leading-relaxed text-muted/75">
                {content.hero.introSecondary}
              </p>
            </StaggerItem>

            <StaggerItem>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Magnetic>
                  <a href="#projects" className="btn-primary group">
                    {content.hero.primaryCta}
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </a>
                </Magnetic>
                <Magnetic>
                  <a
                    href={content.resumePath}
                    download={content.site.resumeFileName}
                    className="btn-ghost group"
                  >
                    <DownloadIcon className="h-4 w-4 text-muted transition-colors group-hover:text-paper" />
                    {content.hero.secondaryCta}
                  </a>
                </Magnetic>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="command-box mt-7 flex max-w-[430px] items-center gap-3 px-3.5 py-3">
                <span
                  aria-hidden="true"
                  className="font-mono text-[11px] text-wine-bright"
                >
                  $
                </span>
                <code className="min-w-0 flex-1 truncate font-mono text-[10px] text-paper/85 sm:text-[11px]">
                  {content.command}
                </code>
                <button
                  type="button"
                  onClick={copyCommand}
                  className="flex h-7 w-7 shrink-0 items-center justify-center border border-line text-muted transition-colors hover:border-wine-bright hover:text-paper"
                  aria-label={
                    copied
                      ? content.hero.commandCopiedLabel
                      : content.hero.copyCommandLabel
                  }
                >
                  {copied ? (
                    <CheckIcon className="h-3.5 w-3.5 text-rose" />
                  ) : (
                    <CopyIcon className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <p className="mt-2.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted/55">
                {copied
                  ? content.hero.copiedCaption
                  : content.hero.commandCaption}
              </p>
            </StaggerItem>
          </Stagger>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.8, ease: EASE }}
          className="marquee-mask mt-14 overflow-hidden border-y border-line py-3.5 lg:mt-20"
          aria-hidden="true"
        >
          <div className="marquee-track flex w-max items-center gap-7">
            {[
              ...content.hero.marqueeTools,
              ...content.hero.marqueeTools,
            ].map((tool, index) => (
              <span
                key={`${tool}-${index}`}
                className="flex items-center gap-7 whitespace-nowrap font-mono text-[10px] uppercase tracking-label text-muted/70"
              >
                {tool}
                <span className="h-1 w-1 rounded-full bg-wine-bright/70" />
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
