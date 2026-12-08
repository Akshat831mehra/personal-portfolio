import { content } from "../data/content";
import { ArrowUpRight, GitHubIcon, LinkedInIcon } from "./ui/Icons";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="container-page flex flex-col gap-6 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <a
            href="#home"
            className="flex h-9 w-9 items-center justify-center border border-wine-bright/50 font-mono text-[12px] text-paper transition-colors hover:bg-wine/25"
            aria-label={content.site.brandAriaLabel}
          >
            {content.site.brandMark}
          </a>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/80">
              © {new Date().getFullYear()} {content.name}
            </p>
            <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.14em] text-muted/50">
              {content.role} · {content.location}
            </p>
          </div>
        </div>

        <p className="font-mono text-[9px] uppercase leading-relaxed tracking-[0.12em] text-muted/50">
          {content.footer.builtWith}
        </p>

        <div className="flex items-center gap-4">
          <a
            href={content.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="text-muted transition-colors hover:text-paper"
            aria-label={content.site.githubLabel}
          >
            <GitHubIcon className="h-4 w-4" />
          </a>
          <a
            href={content.linkedinUrl}
            target="_blank"
            rel="noreferrer"
            className="text-muted transition-colors hover:text-paper"
            aria-label={content.site.linkedinLabel}
          >
            <LinkedInIcon className="h-4 w-4" />
          </a>
          <a
            href="#home"
            className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-label text-muted transition-colors hover:text-paper"
          >
            {content.footer.topLabel} <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </div>
    </footer>
  );
}
