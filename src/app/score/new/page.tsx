"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { useAuth } from "@/components/scorer/auth-provider";
import { ScorerShell } from "@/components/scorer/scorer-shell";
import {
  ApiError,
  apiErrorLabel,
  createGame,
  listOrganizations,
  type Organization,
} from "@/lib/scorer/api";
import { scoringOrganizationChoice } from "@/lib/scorer/organizations";
import { DEFAULT_RULES } from "@/lib/scorer/rules";
import { localStore } from "@/lib/scorer/store";

const FIELD_CLASS =
  "mt-space-xs min-h-12 w-full rounded-none border border-line-strong bg-surface px-space-sm font-body text-body-md text-ink placeholder:text-ink-muted focus:border-accent";

const LABEL_CLASS =
  "block font-label-caps text-label-caps uppercase text-ink-muted";

export default function NewGamePage() {
  const { t } = useI18n();
  const { memberships, scoringOrganizations } = useAuth();
  const router = useRouter();
  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [scheduledStart, setScheduledStart] = useState("");
  const [venue, setVenue] = useState("");
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [organizationError, setOrganizationError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // The API's additive scoringOrganizations is authoritative when present.
  // Older deployments omit it; then the direct-membership scan keeps working.
  const organizationChoice = useMemo(
    () => scoringOrganizationChoice(scoringOrganizations, memberships),
    [memberships, scoringOrganizations],
  );
  const {
    options: serverOptions,
    membershipIds,
    needsSelector,
    defaultId,
  } = organizationChoice;
  const needsOrganization = needsSelector;
  const organizationOptions = serverOptions ?? organizations;

  useEffect(() => {
    if (serverOptions !== null || !needsOrganization) {
      // Deferred so a reset from a changed session does not render in the
      // effect body; the selector is hidden in this branch.
      const timer = window.setTimeout(() => {
        setOrganizations([]);
        setOrganizationId("");
        setOrganizationError(null);
      }, 0);
      return () => window.clearTimeout(timer);
    }
    let cancelled = false;
    listOrganizations()
      .then((all) => {
        if (cancelled) return;
        const available = all.filter((organization) =>
          membershipIds.includes(organization.id),
        );
        setOrganizations(available);
        setOrganizationError(
          available.length === 0 ? t("scorer.newGame.organizationError") : null,
        );
      })
      .catch(() => {
        if (cancelled) return;
        setOrganizations([]);
        setOrganizationError(t("scorer.newGame.organizationError"));
      });
    return () => {
      cancelled = true;
    };
  }, [membershipIds, needsOrganization, serverOptions, t]);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    if (needsOrganization && !organizationId) {
      setError(t("scorer.newGame.organizationRequired"));
      return;
    }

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
        organizationId: needsOrganization
          ? organizationId
          : defaultId ?? undefined,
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

          {needsOrganization ? (
            <label className={LABEL_CLASS}>
              {t("scorer.newGame.organization")}
              <select
                value={organizationId}
                onChange={(event) => setOrganizationId(event.target.value)}
                required
                className={FIELD_CLASS}
              >
                <option value="">{t("scorer.newGame.organizationPlaceholder")}</option>
                {organizationOptions.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {organizationError ? (
            <p role="alert" className="font-body text-body-sm text-accent">
              {organizationError}
            </p>
          ) : null}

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
