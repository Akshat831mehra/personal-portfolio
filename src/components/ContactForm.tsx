import { useState, type FormEvent } from "react";
import { content } from "../data/content";
import { ArrowRight } from "./ui/Icons";

type Status = "idle" | "sending" | "sent" | "error";

type FormSubmitResult = {
  success?: boolean | string;
  message?: string;
  error?: string;
};

function field(data: FormData, name: string) {
  return String(data.get(name) ?? "").trim();
}

function mailtoFallback(data: FormData) {
  const name = field(data, "name");
  const email = field(data, "email");
  const message = field(data, "message");
  const subject = `${content.contactForm.subject}${name ? ` — ${name}` : ""}`;
  const body = [
    `Name: ${name}`,
    `Email: ${email}`,
    "",
    message,
  ].join("\n");

  return `mailto:${content.email}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(body)}`;
}

export function ContactForm() {
  const copy = content.contactForm;
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [mailtoHref, setMailtoHref] = useState(`mailto:${content.email}`);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "sending") return;

    const form = event.currentTarget;
    const data = new FormData(form);

    // Hidden honeypot field — bots fill it, people never see it.
    if (field(data, "_honey").length > 0) return;

    setStatus("sending");
    setError("");

    try {
      const response = await fetch(copy.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name: field(data, "name"),
          email: field(data, "email"),
          message: field(data, "message"),
          _subject: copy.subject,
          _replyto: field(data, "email"),
          _template: "table",
          _captcha: "false",
        }),
      });

      let result: FormSubmitResult | null = null;
      try {
        result = (await response.json()) as FormSubmitResult;
      } catch {
        // Some endpoints return an empty success body.
      }

      const failedFlag =
        result?.success === false || result?.success === "false";
      if (!response.ok || failedFlag) {
        throw new Error(
          result?.message ??
            result?.error ??
            `Request failed with status ${response.status}`,
        );
      }

      setStatus("sent");
      form.reset();
    } catch (submitError) {
      setMailtoHref(mailtoFallback(data));
      setStatus("error");
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong.",
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="relative border border-line bg-surface/30 p-5 sm:p-7"
      action={`https://formsubmit.co/${content.email}`}
      method="POST"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <p className="mono-label text-[10px] text-rose">{copy.title}</p>
        <span className="mono-label text-[9px] text-muted/60">
          {copy.kicker}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="form-label">
          {copy.nameLabel}
          <input
            type="text"
            name="name"
            required
            autoComplete="name"
            maxLength={80}
            placeholder={copy.namePlaceholder}
            className="form-input"
          />
        </label>
        <label className="form-label">
          {copy.emailLabel}
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            maxLength={120}
            placeholder={copy.emailPlaceholder}
            className="form-input"
          />
        </label>
      </div>

      <label className="form-label mt-4 block">
        {copy.messageLabel}
        <textarea
          name="message"
          required
          rows={5}
          maxLength={2000}
          placeholder={copy.messagePlaceholder}
          className="form-input resize-y"
        />
      </label>

      <input
        type="text"
        name="_honey"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />
      <input type="hidden" name="_subject" value={copy.subject} readOnly />
      <input type="hidden" name="_captcha" value="false" readOnly />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[34ch] text-[11px] leading-relaxed text-muted/70">
          {copy.note}
        </p>
        <button
          type="submit"
          disabled={status === "sending"}
          className="btn-primary btn-sm group disabled:cursor-wait disabled:opacity-60"
        >
          {status === "sending" ? copy.sendingLabel : copy.submitLabel}
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
        </button>
      </div>

      <div aria-live="polite" className="mt-3 min-h-[20px] text-[11px]">
        {status === "sent" ? <p className="text-rose">{copy.successMessage}</p> : null}
        {status === "error" ? (
          <p className="text-rose">
            {copy.errorMessage}{" "}
            <a
              href={mailtoHref}
              className="underline underline-offset-2 hover:text-paper"
            >
              {copy.directEmailLabel}
            </a>
            {error ? <span className="text-muted"> ({error})</span> : null}
          </p>
        ) : null}
      </div>
    </form>
  );
}
