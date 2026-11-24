"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { ScorerShell } from "@/components/scorer/scorer-shell";
import { ApiError, apiErrorLabel, createGame } from "@/lib/scorer/api";
import { DEFAULT_RULES } from "@/lib/scorer/rules";
import { localStore } from "@/lib/scorer/store";

const FIELD_CLASS =
  "mt-space-xs min-h-12 w-full rounded-none border border-line-strong bg-surface px-space-sm font-body text-body-md text-ink placeholder:text-ink-muted focus:border-accent";

const LABEL_CLASS =
  "block font-label-caps text-label-caps uppercase text-ink-muted";

export default function NewGamePage() {
  const { t } = useI18n();
  const router = useRouter();
  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [scheduledStart, setScheduledStart] = useState("");
  const [venue, setVenue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    let start: string | null = null;
    if (scheduledStart) {
      const date = new Date(scheduledStart);
      if (Number.isNaN(date.getTime())) {
        setError(t("scorer.newGame.invalidDate"));
        return;
      }
      start = date.toISOString();
    }

    setSubmitting(true);
    try {
      const game = await createGame({
        homeTeam: homeTeam.trim(),
        awayTeam: awayTeam.trim(),
        scheduledStart: start,
        venue: venue.trim() || null,
      });
      await localStore().putGame({
        id: game.id,
        homeTeam: game.homeTeam,
        awayTeam: game.awayTeam,
        scheduledStart: game.scheduledStart,
        venue: game.venue,
        createdAt: game.createdAt,
        lineups: { home: null, away: null },
        rules: structuredClone(DEFAULT_RULES),
      });
      router.push(`/score/${game.id}`);
    } catch (caught) {
      setError(
        apiErrorLabel(caught, t) ??
          (caught instanceof ApiError
            ? caught.message
            : t("scorer.newGame.error")),
      );
      setSubmitting(false);
    }
  }

  return (
    <ScorerShell
      title={t("scorer.newGame.title")}
      subtitle={t("scorer.newGame.subtitle")}
      backHref="/score"
    >
      <form
        onSubmit={(event) => void submit(event)}
        className="border border-line-strong bg-raised"
      >
        <div className="space-y-space-md px-space-md py-space-md">
          <label className={LABEL_CLASS}>
            {t("scorer.newGame.homeTeam")}
            <input
              type="text"
              value={homeTeam}
              onChange={(event) => setHomeTeam(event.target.value)}
              required
              maxLength={120}
              placeholder={t("scorer.newGame.homePlaceholder")}
              className={FIELD_CLASS}
            />
          </label>

          <label className={LABEL_CLASS}>
            {t("scorer.newGame.awayTeam")}
            <input
              type="text"
              value={awayTeam}
              onChange={(event) => setAwayTeam(event.target.value)}
              required
              maxLength={120}
              placeholder={t("scorer.newGame.awayPlaceholder")}
              className={FIELD_CLASS}
            />
          </label>

          <label className={LABEL_CLASS}>
            {t("scorer.newGame.scheduledStart")}
            <input
              type="datetime-local"
              value={scheduledStart}
              onChange={(event) => setScheduledStart(event.target.value)}
              className={FIELD_CLASS}
            />
          </label>

          <label className={LABEL_CLASS}>
            {t("scorer.newGame.venue")}
            <input
              type="text"
              value={venue}
              onChange={(event) => setVenue(event.target.value)}
              maxLength={200}
              placeholder={t("scorer.newGame.venuePlaceholder")}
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
        </div>

        <div className="flex flex-wrap justify-end gap-space-sm border-t border-line px-space-md py-space-md">
          <button
            type="button"
            onClick={() => router.push("/score")}
            className="inline-flex min-h-12 items-center justify-center rounded-none border border-line-strong px-space-lg font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent"
          >
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-12 items-center justify-center rounded-none border border-accent bg-accent px-space-lg font-label-caps text-label-caps uppercase text-band-ink hover:bg-band disabled:opacity-60"
          >
            {submitting ? t("scorer.newGame.submitting") : t("scorer.newGame.submit")}
          </button>
        </div>
      </form>
    </ScorerShell>
  );
}
