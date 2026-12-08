import { content } from "../data/content";
import { ContactForm } from "./ContactForm";
import {
  ArrowUpRight,
  GitHubIcon,
  LinkedInIcon,
  MailIcon,
  MapPinIcon,
} from "./ui/Icons";
import { Reveal } from "./ui/Reveal";

const icons = {
  mail: MailIcon,
  linkedin: LinkedInIcon,
  github: GitHubIcon,
  phone: MailIcon,
} as const;

export function Contact() {
  const heading = content.headings.contact;
  const channels = content.contactChannels;

  return (
    <section
      id="contact"
      className="section relative overflow-hidden border-t border-line"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[720px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(114,47,55,0.22),transparent_66%)] blur-3xl"
      />

      <div className="container-page relative">
        <Reveal>
          <p className="section-kicker">{heading.kicker}</p>
        </Reveal>

        <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal delay={0.05}>
            <h2 className="section-heading">
              {heading.title}
              <br />
              <span className="text-muted/75">{heading.titleMuted}</span>
            </h2>
          </Reveal>
          <Reveal delay={0.12}>
            <p className="max-w-sm text-[13px] leading-relaxed text-muted lg:text-right">
              {heading.description}
            </p>
          </Reveal>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:mt-16 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-12">
          {/* Contact channels: deliberately a single vertical column. */}
          <div className="grid grid-cols-1 gap-px bg-line">
            {channels.map((channel, index) => {
              const Icon = icons[channel.icon];
              return (
                <Reveal key={channel.label} delay={0.05 * index}>
                  <a
                    href={channel.href}
                    {...(channel.external
                      ? { target: "_blank", rel: "noreferrer" }
                      : {})}
                    className="group flex h-full items-center gap-4 bg-ink p-5 transition-colors duration-300 hover:bg-surface/60 sm:p-6"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-line bg-surface/40 text-muted transition-colors group-hover:border-wine-bright/50 group-hover:text-rose">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="mono-label block text-[9px] text-muted/60">
                        {channel.label}
                      </span>
                      <span className="mt-2 block break-all font-mono text-[11px] tracking-[0.02em] text-paper/90">
                        {channel.value}
                      </span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-muted/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-rose" />
                  </a>
                </Reveal>
              );
            })}
          </div>

          <Reveal delay={0.12}>
            <ContactForm />
          </Reveal>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-label text-muted/60">
            <MapPinIcon className="h-3.5 w-3.5 text-wine-bright" />
            {content.contactLocation}
          </p>
          <p className="font-mono text-[9px] uppercase tracking-label text-muted/50">
            {content.contactFootnote}
          </p>
        </div>
      </div>
    </section>
  );
}
