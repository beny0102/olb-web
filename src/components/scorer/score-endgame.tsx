"use client";

import { useI18n } from "@/components/i18n-provider";
import { primaryButton, secondaryButton } from "@/components/scorer/buttons";
import type { FinishReason } from "@/lib/scorer/finish";
import { finishExplanation, finishMode, finishTitle } from "@/lib/scorer/finish";
import type { RulesProfile } from "@/lib/scorer/rules";
import type { EndBanner } from "@/lib/scorer/score-page";
import type { LocalGame } from "@/lib/scorer/types";
import type { GameState } from "@/lib/types";

interface FinishPanelProps {
  game: LocalGame;
  state: GameState;
  closing: ReturnType<typeof finishMode>;
  rules: RulesProfile;
  working: boolean;
  onFinish: (reason: FinishReason) => void;
  onCancel: () => void;
}

/** Explains and confirms the ending the rules currently allow. */
export function FinishPanel({
  game,
  state,
  closing,
  rules,
  working,
  onFinish,
  onCancel,
}: FinishPanelProps) {
  const { t } = useI18n();
  const half = t(state.half === "top" ? "scorer.half.top" : "scorer.half.bottom");

  return (
    <section className="border border-line-strong bg-raised px-space-md py-space-md">
      <p className="font-label-caps text-label-caps uppercase text-accent">
        {finishTitle(closing, t)}
      </p>
      <p className="mt-space-xs font-display text-headline-sm text-ink">
        {game.awayTeam} {state.score.away} — {state.score.home} {game.homeTeam}
      </p>
      <p className="mt-space-xs font-body text-body-sm text-ink-muted">
        {t("scorer.score.inningSubtitle", { inning: state.inning, half })}
      </p>
      <p className="mt-space-xs font-body text-body-md text-ink-muted">
        {finishExplanation(state, closing, rules, t)}
      </p>
      <div className="mt-space-md flex flex-wrap gap-space-sm">
        {closing === "completed" ? (
          <>
            <button
              type="button"
              className={primaryButton}
              onClick={() => onFinish("completed")}
              disabled={working}
            >
              {t("scorer.score.confirmFinish")}
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={onCancel}
              disabled={working}
            >
              {t("common.cancel")}
            </button>
          </>
        ) : closing === "shortened" ? (
          <>
            <button
              type="button"
              className={primaryButton}
              onClick={() => onFinish("shortened")}
              disabled={working}
            >
              {t("scorer.score.confirmShortened")}
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={onCancel}
              disabled={working}
            >
              {t("scorer.score.keepScoring")}
            </button>
          </>
        ) : (
          <button
            type="button"
            className={secondaryButton}
            onClick={onCancel}
            disabled={working}
          >
            {t("common.back")}
          </button>
        )}
      </div>
    </section>
  );
}

interface InningEndBannerProps {
  banner: EndBanner;
  working: boolean;
  onFinish: () => void;
  onContinue: () => void;
}

/** The mercy/regulation prompt shown right after the inning-closing out. */
export function InningEndBanner({
  banner,
  working,
  onFinish,
  onContinue,
}: InningEndBannerProps) {
  const { t } = useI18n();

  return (
    <section className="border-l-4 border-accent bg-accent-soft px-space-sm py-space-sm">
      <p className="font-display text-headline-sm text-ink">
        {banner.kind === "mercy"
          ? t("scorer.score.mercyBanner", {
              runs: banner.runs,
              inning: banner.afterInning,
            })
          : t("scorer.score.regulationComplete")}
      </p>
      <div className="mt-space-sm flex flex-wrap gap-space-sm">
        <button
          type="button"
          className={primaryButton}
          onClick={onFinish}
          disabled={working}
        >
          {t("scorer.score.finish")}
        </button>
        <button
          type="button"
          className={secondaryButton}
          onClick={onContinue}
          disabled={working}
        >
          {t("scorer.score.continue")}
        </button>
      </div>
    </section>
  );
}
