"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useI18n } from "./i18n-provider";
import {
  LOCALE_COOKIE,
  LOCALE_LABEL,
  LOCALES,
  type Locale,
} from "@/lib/i18n/config";

function persistLocale(locale: Locale): void {
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function LocaleSwitcher({ className = "" }: { className?: string }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(next: string): void {
    if (next !== "es" && next !== "en") return;
    persistLocale(next);
    startTransition(() => router.refresh());
  }

  return (
    <label
      className={`inline-flex min-h-9 items-center gap-2 border border-line px-2 font-label-caps text-label-caps uppercase text-ink-muted ${className}`}
    >
      <span className="sr-only">{t("common.language")}</span>
      <span aria-hidden="true">{t("common.language")}</span>
      <select
        aria-label={t("common.switchLanguage")}
        value={locale}
        disabled={pending}
        onChange={(event) => change(event.target.value)}
        className="min-h-8 bg-transparent font-body text-body-sm text-ink outline-none"
      >
        {LOCALES.map((value) => (
          <option key={value} value={value}>
            {LOCALE_LABEL[value]}
          </option>
        ))}
      </select>
    </label>
  );
}
