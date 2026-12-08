import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { content } from "../data/content";
import { useActiveSection } from "../hooks/useActiveSection";
import {
  ArrowUpRight,
  CloseIcon,
  DownloadIcon,
  GitHubIcon,
  LinkedInIcon,
  MenuIcon,
} from "./ui/Icons";

export function Nav() {
  const [open, setOpen] = useState(false);
  const ids = useMemo(
    () => ["home", ...content.navigation.map((item) => item.id)],
    [],
  );
  const active = useActiveSection(ids);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-ink/70 backdrop-blur-xl">
        <div className="container-page relative flex h-16 items-center justify-between gap-4">
          <a
            href="#home"
            className="group flex items-center gap-3"
            aria-label={content.site.brandAriaLabel}
          >
            <span className="flex h-9 w-9 items-center justify-center border border-wine-bright/60 font-mono text-[13px] tracking-[0.02em] text-paper transition-colors duration-300 group-hover:border-wine-bright group-hover:bg-wine/25">
              {content.site.brandMark}
            </span>
            <span className="hidden font-mono text-[10px] uppercase leading-tight tracking-label text-muted sm:block">
              {content.site.brandSubtitle}
            </span>
          </a>

          <nav
            aria-label={content.site.primaryNavLabel}
            className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-7 lg:flex"
          >
            {content.navigation.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="nav-link"
                data-active={active === item.id}
                aria-current={active === item.id ? "true" : undefined}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={content.resumePath}
              download={content.site.resumeFileName}
              className="group hidden h-9 items-center gap-2 border border-line px-4 font-mono text-[10px] uppercase tracking-label text-paper transition-colors duration-300 hover:border-wine-bright hover:bg-wine sm:inline-flex"
            >
              <DownloadIcon className="h-3.5 w-3.5 text-muted transition-colors group-hover:text-paper" />
              {content.site.resumeLabel}
            </a>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center border border-line text-paper transition-colors hover:border-wine-bright hover:bg-wine/20 lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? content.site.closeMenuLabel : content.site.openMenuLabel}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? (
                <CloseIcon className="h-5 w-5" />
              ) : (
                <MenuIcon className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 z-[65] flex flex-col bg-ink/[0.985] backdrop-blur-xl lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="container-page flex h-16 shrink-0 items-center justify-between border-b border-line">
              <span className="flex h-9 w-9 items-center justify-center border border-wine-bright/60 font-mono text-[13px]">
                {content.site.brandMark}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-10 w-10 items-center justify-center border border-line text-paper"
                aria-label={content.site.closeMenuLabel}
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            <nav
              aria-label={content.site.mobileMenuLabel}
              className="container-page flex flex-1 flex-col justify-center gap-1 py-8"
            >
              {content.navigation.map((item, index) => (
                <motion.a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setOpen(false)}
                  className="group flex items-baseline gap-4 border-b border-line/70 py-4"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.04 + index * 0.045,
                    duration: 0.45,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <span className="mono-label w-6 text-[9px] text-wine-bright">
                    0{index + 1}
                  </span>
                  <span className="text-[2rem] font-medium tracking-[-0.04em] text-paper transition-colors group-hover:text-rose">
                    {item.label}
                  </span>
                  <ArrowUpRight className="ml-auto h-5 w-5 text-muted transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-rose" />
                </motion.a>
              ))}
            </nav>

            <div className="container-page shrink-0 border-t border-line py-6">
              <a
                href={content.resumePath}
                download={content.site.resumeFileName}
                className="btn-primary w-full"
                onClick={() => setOpen(false)}
              >
                <DownloadIcon />
                {content.site.downloadResumeLabel}
              </a>
              <div className="mt-5 flex items-center gap-5">
                <a
                  href={content.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-label text-muted hover:text-paper"
                >
                  <GitHubIcon className="h-4 w-4" /> {content.site.githubLabel}
                </a>
                <a
                  href={content.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-label text-muted hover:text-paper"
                >
                  <LinkedInIcon className="h-4 w-4" /> {content.site.linkedinLabel}
                </a>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
