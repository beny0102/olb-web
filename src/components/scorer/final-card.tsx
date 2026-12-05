"use client";

import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import { primaryButton, secondaryButton } from "@/components/scorer/buttons";
import { VIEWER_URL } from "@/lib/scorer/config";

interface FinalCardProps {
  awayTeam: string;
  homeTeam: string;
  awayScore: number;
  homeScore: number;
  gameId: string;
  status: string;
}

/** The closing card shown once the game is final or forfeited. */
export function FinalCard({
  awayTeam,
  homeTeam,
  awayScore,
  homeScore,
  gameId,
  status,
}: FinalCardProps) {
  const { t } = useI18n();

  return (
    <section className="border border-line-strong bg-raised px-space-md py-space-lg text-center">
      <p className="font-label-caps text-label-caps uppercase text-accent">
        {status === "forfeit"
          ? t("scorer.score.forfeit")
          : status === "suspended"
            ? t("scorer.score.suspended")
            : t("scorer.score.final")}
      </p>
      <h2 className="mt-space-xs font-display text-headline-lg-mobile text-ink">
        {awayTeam} {awayScore} — {homeScore} {homeTeam}
      </h2>
      <p className="mt-space-sm font-body text-body-md text-ink-muted">
        {t("scorer.score.finalBody")}
      </p>
      <div className="mt-space-lg flex flex-wrap justify-center gap-space-sm">
        <Link href="/score" className={primaryButton}>
          {t("scorer.score.backHome")}
        </Link>
        <a href={`${VIEWER_URL}/score/${gameId}`} className={secondaryButton}>
          {t("scorer.score.viewInViewer")}
        </a>
      </div>
    </section>
  );
}
