"use client";

import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import { USERS_BUTTON as BUTTON } from "../shared/styles";

export function SessionCard({
  mode,
  message,
}: {
  mode: "login" | "forbidden";
  message: string | null;
}) {
  const { t } = useI18n();
  const login = mode === "login";
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-12 md:px-8">
      <section className="border border-line-strong bg-raised">
        <div className={login ? "h-1 bg-accent" : "h-1 bg-gold"} />
        <div className="p-6 md:p-8">
          <span className="font-label-caps text-label-caps uppercase text-accent">
            {login
              ? t("admin.users.session.loginKicker")
              : t("admin.users.session.forbiddenKicker")}
          </span>
          <h1 className="mt-1 font-display text-headline-md uppercase text-ink">
            {t("admin.users.session.title")}
          </h1>
          <p className="mt-2 font-body text-body-md text-ink-muted">
            {message ??
              (login
                ? t("admin.users.session.loginMessage")
                : t("admin.users.session.forbiddenMessage"))}
          </p>
          <p className="mt-3 font-body text-body-sm text-ink-muted">
            {login
              ? t("admin.users.session.loginHint")
              : t("admin.users.session.forbiddenHint")}
          </p>
          <Link href="/admin" className={`${BUTTON} mt-6 w-full md:w-auto`}>
            {t("admin.users.session.goToConsole")}
          </Link>
        </div>
      </section>
    </div>
  );
}
