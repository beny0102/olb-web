"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useI18n } from "@/components/i18n-provider";
import { primaryButton, secondaryButton } from "@/components/scorer/buttons";
import { ScorerShell } from "@/components/scorer/scorer-shell";
import { reportClientError } from "@/lib/error-reporting";

export default function ScoreError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const { t } = useI18n();

  useEffect(() => {
    // Remote error reporting is not implemented: no telemetry endpoint exists.
    reportClientError("score", error);
  }, [error]);

  return (
    <ScorerShell title={t("scorer.error.title")} backHref="/score">
      <div role="alert" className="border border-line-strong bg-raised px-space-md py-space-md">
        <p className="font-label-caps text-label-caps uppercase text-accent">
          {t("scorer.error.kicker")}
        </p>
        <p className="mt-space-xs font-display text-headline-sm uppercase text-ink">
          {t("scorer.error.title")}
        </p>
        <p className="mt-space-xs font-body text-body-sm text-ink-muted">
          {t("scorer.error.body")}
        </p>
        <div className="mt-space-md flex flex-wrap gap-space-sm">
          <button type="button" className={primaryButton} onClick={() => retry()}>
            {t("common.retry")}
          </button>
          <Link href="/score" className={secondaryButton}>
            {t("scorer.score.backHome")}
          </Link>
        </div>
      </div>
    </ScorerShell>
  );
}
