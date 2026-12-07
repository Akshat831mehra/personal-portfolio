import { content } from "../data/content";
import {
  ArrowUpRight,
  GitHubIcon,
  LinkedInIcon,
  MailIcon,
  MapPinIcon,
} from "./ui/Icons";
import { Reveal } from "./ui/Reveal";

const channels = [
  {
    label: "Email",
    value: content.email,
    href: `mailto:${content.email}`,
    icon: MailIcon,
    external: false,
  },
  {
    label: "LinkedIn",
    value: "in/akshat-mehra-9a7ab9222",
    href: content.linkedinUrl,
    icon: LinkedInIcon,
    external: true,
  },
  {
    label: "GitHub",
    value: `@${content.githubUsername}`,
    href: content.githubUrl,
    icon: GitHubIcon,
    external: true,
  },
];

export function Contact() {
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
          <p className="section-kicker">Contact — 06</p>
        </Reveal>

        <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal delay={0.05}>
            <h2 className="section-heading">
              Let&apos;s build something
              <br />
              <span className="text-muted/75">that stays up.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.12}>
            <p className="max-w-sm text-[13px] leading-relaxed text-muted lg:text-right">
              Platform, cloud or reliability work — or just a good production
              war story. My inbox is open.
            </p>
          </Reveal>
        </div>

        <Reveal className="mt-12 lg:mt-16">
          <a
            href={`mailto:${content.email}`}
            className="group flex items-center justify-between gap-4 border-y border-line py-7 transition-colors duration-500 hover:border-wine-bright/50 sm:py-9"
          >
            <span className="font-mono text-[clamp(1.55rem,6vw,5.2rem)] uppercase leading-none tracking-[-0.055em] text-paper transition-colors duration-500 group-hover:text-rose">
              Get in touch
            </span>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-wine-bright/45 bg-wine/10 text-rose transition-all duration-500 group-hover:bg-wine group-hover:text-paper sm:h-14 sm:w-14">
              <ArrowUpRight className="h-5 w-5 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 sm:h-6 sm:w-6" />
            </span>
          </a>
        </Reveal>

        <div className="mt-8 grid gap-px bg-line sm:grid-cols-3">
          {channels.map((channel, index) => {
            const Icon = channel.icon;
            return (
              <Reveal key={channel.label} delay={0.05 * index}>
                <a
                  href={channel.href}
                  {...(channel.external
                    ? { target: "_blank", rel: "noreferrer" }
                    : {})}
                  className="group flex h-full flex-col gap-6 bg-ink p-5 transition-colors duration-300 hover:bg-surface/60 sm:p-6"
                >
                  <div className="flex items-center justify-between">
                    <Icon className="h-4 w-4 text-muted transition-colors group-hover:text-rose" />
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-rose" />
                  </div>
                  <div>
                    <p className="mono-label text-[8px] text-muted/60">
                      {channel.label}
                    </p>
                    <p className="mt-2 break-all font-mono text-[11px] tracking-[0.02em] text-paper/90">
                      {channel.value}
                    </p>
                  </div>
                </a>
              </Reveal>
            );
          })}
        </div>

        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-label text-muted/60">
            <MapPinIcon className="h-3.5 w-3.5 text-wine-bright" />
            Jaipur, India · IST (UTC+5:30)
          </p>
          <p className="font-mono text-[9px] uppercase tracking-label text-muted/50">
            No recruiters, no dashboards. Just a conversation.
          </p>
        </div>
      </div>
    </section>
  );
}
