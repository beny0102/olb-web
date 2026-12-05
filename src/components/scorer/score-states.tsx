"use client";

import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import { ReadOnlyPanel } from "@/components/scorer/read-only-panel";
import { ScorerShell } from "@/components/scorer/scorer-shell";
import { secondaryButton } from "@/components/scorer/buttons";
import type { Membership } from "@/lib/scorer/auth";
import type { LocalGame } from "@/lib/scorer/types";
import type { GameState } from "@/lib/types";

export function ScoreLoadingState({ id }: { id: string }) {
  const { t } = useI18n();
  return (
    <ScorerShell
      title={t("scorer.score.title")}
      backHref={id ? `/score/${id}` : "/score"}
      gameId={id || undefined}
    >
      <p className="border border-line bg-raised px-space-md py-space-md font-body text-body-md text-ink-muted">
        {t("scorer.score.loading")}
      </p>
    </ScorerShell>
  );
}

export function ScoreUnavailableState({
  id,
  error,
}: {
  id: string;
  error: string | null;
}) {
  const { t } = useI18n();
  return (
    <ScorerShell
      title={t("scorer.score.title")}
      backHref="/score"
      gameId={id || undefined}
    >
      <div className="border border-line-strong bg-raised px-space-md py-space-md">
        <p className="font-display text-headline-sm text-ink">
          {error ?? t("scorer.score.gameNotFound")}
        </p>
        <Link href="/score" className={`${secondaryButton} mt-space-md`}>
          {t("scorer.score.backHome")}
        </Link>
      </div>
    </ScorerShell>
  );
}

export function ScoreNoSetupState({ game }: { game: LocalGame }) {
  const { t } = useI18n();
  return (
    <ScorerShell
      title={`${game.awayTeam} @ ${game.homeTeam}`}
      backHref={`/score/${game.id}`}
      gameId={game.id}
    >
      <p className="border border-line bg-raised px-space-md py-space-md font-body text-body-md text-ink-muted">
        {t("scorer.score.noLineups")}
      </p>
    </ScorerShell>
  );
}

export function ScoreLockedState({ game }: { game: LocalGame }) {
  const { t } = useI18n();
  return (
    <ScorerShell
      title={`${game.awayTeam} @ ${game.homeTeam}`}
      subtitle={t("scorer.lock.title")}
      backHref={`/score/${game.id}`}
      backLabel={t("scorer.score.gameBack")}
      gameId={game.id}
      hideSync
    >
      <div
        role="status"
        className="border-l-4 border-gold bg-surface-low px-space-md py-space-md"
      >
        <p className="font-display text-headline-sm text-ink">
          {t("scorer.lock.readOnly")}
        </p>
        <p className="mt-space-xs font-body text-body-md text-ink-muted">
          {t("scorer.lock.hint")}
        </p>
        <Link href="/score" className={`${secondaryButton} mt-space-md`}>
          {t("scorer.lock.backHome")}
        </Link>
      </div>
    </ScorerShell>
  );
}

export function ScoreReadOnlyState({
  game,
  state,
  memberships,
  pending,
  statusLabel,
}: {
  game: LocalGame;
  state: GameState;
  memberships: Membership[];
  pending: number;
  statusLabel: string;
}) {
  const { t } = useI18n();
  return (
    <ScorerShell
      title={`${game.awayTeam} @ ${game.homeTeam}`}
      backHref={`/score/${game.id}`}
      backLabel={t("scorer.score.gameBack")}
      gameId={game.id}
      hideSync
    >
      <ReadOnlyPanel
        gameId={game.id}
        memberships={memberships}
        pendingPlays={pending}
        scoreline={`${game.awayTeam} ${state.score.away} — ${state.score.home} ${game.homeTeam}`}
        statusLabel={statusLabel}
      />
    </ScorerShell>
  );
}
