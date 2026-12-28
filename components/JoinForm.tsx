"use client";

import { useState, type FormEvent } from "react";
import { footer, site } from "@/lib/content";
import { ChevronsRightIcon } from "./icons";

type Status = "idle" | "submitting" | "success" | "error";

export function JoinForm({ interest }: { interest?: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  const busy = status === "submitting" || status === "success";

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    const form = event.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = new FormData(form);
    setStatus("submitting");
    setMessage("");

    try {
      const response = await fetch("/api/join", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          interest: interest ?? "",
          source: "website",
          website: String(formData.get("website") ?? ""),
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; message?: string; error?: string }
        | null;

      if (!response.ok || !data?.ok) {
        setStatus("error");
        setMessage(data?.error || footer.join.error);
        return;
      }

      setStatus("success");
    } catch {
      setStatus("error");
      setMessage(footer.join.error);
    }
  };

  const label =
    status === "success"
      ? footer.join.success
      : status === "submitting"
        ? footer.join.submitting
        : footer.join.idle;

  return (
    <form className="rl-foot__col rl-foot__join" onSubmit={onSubmit} noValidate={false}>
      <h3>{footer.join.title}</h3>
      <input
        type="email"
        name="email"
        required
        placeholder={footer.join.placeholder}
        aria-label="Email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        disabled={busy}
      />
      <input
        className="rl-hp"
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      <button type="submit" className="rl-foot__start" disabled={busy}>
        {label}
        <span>
          <ChevronsRightIcon />
        </span>
      </button>
      {status === "error" && message ? (
        <p className="rl-foot__msg rl-foot__msg--error" role="alert">
          {message}
        </p>
      ) : null}
      {status === "success" ? (
        <p className="rl-foot__msg" role="status">
          Thanks! You’re on the list — we’ll be in touch soon.
        </p>
      ) : null}

      <div className="rl-foot__contact">
        <p>Prefer to talk? Reach us directly.</p>
        <a href={`mailto:${site.email}`}>{site.email}</a>
        <a
          href={site.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat on WhatsApp: ${site.phoneDisplay}`}
        >
          WhatsApp · {site.phoneDisplay}
        </a>
      </div>
    </form>
  );
}
