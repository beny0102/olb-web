"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { ApiError, apiErrorLabel } from "@/lib/scorer/api";
import { useAuth } from "./auth-provider";

const FIELD_CLASS =
  "mt-space-xs min-h-12 w-full rounded-none border border-line-strong bg-surface px-space-sm font-body text-body-md text-ink placeholder:text-ink-muted focus:border-accent";

const LABEL_CLASS =
  "block font-label-caps text-label-caps uppercase text-ink-muted";

/** Email/password login. The local game list stays usable without a session. */
export function LoginCard() {
  const { t } = useI18n();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email.trim(), password);
    } catch (caught) {
      setError(
        apiErrorLabel(caught, t) ??
          (caught instanceof ApiError
            ? caught.message
            : t("scorer.login.error")),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="login-heading"
      className="border border-line-strong bg-raised"
    >
      <header className="border-b border-line px-space-md py-space-sm">
        <h2 id="login-heading" className="font-display text-headline-sm text-ink">
          {t("scorer.login.title")}
        </h2>
        <p className="mt-space-xs font-body text-body-sm text-ink-muted">
          {t("scorer.login.intro")}
        </p>
      </header>

      <form
        onSubmit={(event) => void submit(event)}
        className="space-y-space-md px-space-md py-space-md"
      >
        <label className={LABEL_CLASS}>
          {t("scorer.login.email")}
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="username"
            placeholder={t("scorer.login.emailPlaceholder")}
            className={FIELD_CLASS}
          />
        </label>

        <label className={LABEL_CLASS}>
          {t("scorer.login.password")}
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="current-password"
            className={FIELD_CLASS}
          />
        </label>

        {error ? (
          <p
            role="alert"
            className="border-l-4 border-accent bg-accent-soft px-space-sm py-space-sm font-body text-body-md text-ink"
          >
            {error}
          </p>
        ) : null}

        <p className="font-body text-body-sm text-ink-muted">
          {t("scorer.login.demo")}
        </p>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-none border border-accent bg-accent px-space-lg font-label-caps text-label-caps uppercase text-band-ink hover:bg-band disabled:opacity-60"
        >
          {submitting ? t("scorer.login.submitting") : t("scorer.login.submit")}
        </button>
      </form>
    </section>
  );
}
