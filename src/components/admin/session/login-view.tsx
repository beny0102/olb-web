"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { AdminApiError, adminApiBase } from "@/lib/admin-api";
import { loginErrorMessage } from "@/lib/admin";
import { Field, FormMessage, Submit, type Message } from "../shared/primitives";
import { FORM_INPUT as INPUT } from "../shared/styles";

export function LoginView({
  initialError,
  onLogin,
}: {
  initialError: string | null;
  onLogin: (email: string, password: string) => Promise<void>;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(
    initialError ? { kind: "error", text: initialError } : null,
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage(null);
    try {
      await onLogin(String(data.get("email") ?? ""), String(data.get("password") ?? ""));
    } catch (error) {
      setMessage({
        kind: "error",
        text:
          error instanceof AdminApiError
            ? loginErrorMessage(error.status, t)
            : t("admin.error.unexpected"),
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-12 md:px-8">
      <section className="border border-line-strong bg-raised">
        <div className="h-1 bg-accent" />
        <div className="p-6 md:p-8">
          <span className="font-label-caps text-label-caps uppercase text-accent">
            {t("admin.login.kicker")}
          </span>
          <h1 className="mt-1 font-display text-headline-md uppercase text-ink">
            {t("admin.login.title")}
          </h1>
          <p className="mt-2 font-body text-body-sm text-ink-muted">
            {t("admin.login.introBefore")} <span className="font-mono">org_admin</span>{" "}
            {t("admin.login.introAfter")}
          </p>

          <form data-testid="form-login" onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Field label={t("admin.login.email")} htmlFor="admin-email">
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                className={INPUT}
                placeholder="admin@liga-metropolitana.olb"
              />
            </Field>
            <Field label={t("admin.login.password")} htmlFor="admin-password">
              <input
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className={INPUT}
              />
            </Field>
            <FormMessage message={message} />
            <Submit pending={pending}>{t("admin.login.submit")}</Submit>
          </form>

          <div className="mt-6 border-t border-line pt-4">
            <div className="font-label-caps text-label-caps uppercase text-ink">
              {t("admin.login.demoTitle")}
            </div>
            <p className="mt-1 font-mono text-[12px] break-all text-ink-muted">
              admin@liga-metropolitana.olb · olb-demo-admin
            </p>
            <p className="mt-1 font-body text-body-sm text-ink-muted">
              {t("admin.login.demoNote")}
            </p>
          </div>
        </div>
      </section>
      <p className="mt-4 text-center font-body text-body-sm text-ink-muted">
        {t("admin.login.apiLabel")} <span className="font-mono">{adminApiBase()}</span>
      </p>
    </div>
  );
}
