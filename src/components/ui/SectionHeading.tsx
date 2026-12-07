import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

type SectionHeadingProps = {
  kicker: string;
  title: ReactNode;
  description?: ReactNode;
  className?: string;
  align?: "left" | "center";
};

export function SectionHeading({
  kicker,
  title,
  description,
  className = "",
  align = "left",
}: SectionHeadingProps) {
  return (
    <Reveal
      className={`${align === "center" ? "mx-auto text-center" : ""} ${className}`}
    >
      <p
        className={`section-kicker ${align === "center" ? "justify-center" : ""}`}
      >
        {kicker}
      </p>
      <h2 className="section-heading mt-5">{title}</h2>
      {description ? (
        <p
          className={`mt-5 max-w-xl text-[15px] leading-relaxed text-muted ${
            align === "center" ? "mx-auto" : ""
          }`}
        >
          {description}
        </p>
      ) : null}
    </Reveal>
  );
}
