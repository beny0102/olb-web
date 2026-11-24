"use client";

import { useI18n } from "@/components/i18n-provider";

export default function PortalError({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <div className="border-l-4 border-accent bg-raised p-6">
        <p className="font-label-caps text-label-caps uppercase text-accent">
          {t("portal.error.kicker")}
        </p>
        <h1 className="mt-2 font-display text-headline-md uppercase text-ink">
          {t("portal.error.title")}
        </h1>
        <p className="mt-2 font-body text-body-sm text-ink-muted">
          {t("portal.error.body")}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 border-b-2 border-transparent bg-band px-6 py-3 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band-ink transition-colors hover:border-accent"
        >
          {t("portal.common.retry")}
        </button>
      </div>
    </div>
  );
}
