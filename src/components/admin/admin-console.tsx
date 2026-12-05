"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useI18n } from "@/components/i18n-provider";
import { APP_TIME_ZONE, LOCALE_TAG } from "@/lib/i18n/config";
import type { Locale, Translate } from "@/lib/i18n";
import {
  ADMIN_TOKEN_KEY,
  adminConflictMessage,
  adminErrorMessage,
  competitionPayload,
  gameDeleteErrorMessage,
  gamePayload,
  gameReschedulePayload,
  gameStatusLabel,
  loginErrorMessage,
  orgAdminMemberships,
  playerPayload,
  rosterEntryPayload,
  seasonPayload,
  shouldReloadSeason,
  teamPayload,
  teamSeasonPayload,
  toDateTimeLocalValue,
  type AdminMembership,
  type AdminOrganization,
  type AdminPlayer,
  type AdminTeam,
  type AdminUser,
} from "@/lib/admin";
import {
  AdminApiError,
  adminApiBase,
  createCompetition,
  createGame,
  createPlayer,
  createRosterEntry,
  createSeason,
  createTeam,
  createTeamSeason,
  deleteGame,
  getTeamSeason,
  listCompetitions,
  listGames,
  listOrganizationPlayers,
  listOrganizationTeams,
  listOrganizations,
  listSeasons,
  listTeamSeasons,
  login,
  logout,
  me,
  updateGame,
} from "@/lib/admin-api";
import { CompetitionCatalog } from "@/components/admin/competitions/competition-catalog";
import { PlayerCatalog } from "@/components/admin/players/player-catalog";
import { RosterCatalog } from "@/components/admin/rosters/roster-catalog";
import { SeasonCatalog } from "@/components/admin/seasons/season-catalog";
import { TeamCatalog } from "@/components/admin/teams/team-catalog";
import { TeamSeasonCatalog } from "@/components/admin/team-seasons/team-season-catalog";
import { OnboardingChecklist } from "@/components/admin/onboarding-checklist";
import { RedactionPanel } from "@/components/admin/redaction-panel";
import { TransferPanel } from "@/components/admin/transfer-panel";
import { listUsers } from "@/lib/admin-users";
import { scoreGamePath } from "@/lib/score";
import type {
  LeagueCompetition,
  LeagueGame,
  LeagueRosterEntry,
  LeagueSeason,
  LeagueTeamSeason,
} from "@/lib/types";

type Phase = "booting" | "login" | "no-access" | "ready";
type Message = { kind: "ok" | "error"; text: string } | null;

const INPUT =
  "min-h-12 w-full border border-line-strong bg-raised px-3 font-body text-body-md text-ink outline-none transition-colors focus:border-band disabled:cursor-not-allowed disabled:bg-surface-low disabled:text-ink-muted";
const LABEL = "font-label-caps text-label-caps uppercase text-ink-muted";
const BUTTON =
  "min-h-12 border-b-2 border-transparent bg-band px-6 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band-ink transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-60";
const EMPTY = "font-body text-body-sm text-ink-muted";

function errorText(error: unknown, t: Translate): string {
  if (!(error instanceof AdminApiError)) return t("admin.error.unexpected");
  return error.status === 409
    ? adminConflictMessage(error.detail, t)
    : adminErrorMessage(error.status, t);
}

function formatTimestamp(value: string | null, localeTag: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(localeTag, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: APP_TIME_ZONE,
  }).format(date);
}

function FormCard({
  testId,
  kicker,
  title,
  description,
  children,
}: {
  testId: string;
  kicker: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section id={testId} data-testid={testId} className="border border-line-strong bg-raised">
      <div className="h-1 bg-band" />
      <div className="p-5 md:p-6">
        <span className="font-label-caps text-label-caps uppercase text-accent">{kicker}</span>
        <h2 className="mt-1 font-display text-headline-sm uppercase text-ink">{title}</h2>
        {description ? (
          <p className="mt-2 font-body text-body-sm text-ink-muted">{description}</p>
        ) : null}
        <div className="mt-4">{children}</div>
      </div>
    </section>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className={LABEL}>
        {label}
      </label>
      {children}
      {hint ? <span className="font-body text-body-sm text-ink-muted">{hint}</span> : null}
    </div>
  );
}

function FormMessage({ message }: { message: Message }) {
  if (!message) return null;
  return (
    <p
      role="status"
      aria-live="polite"
      className={
        message.kind === "ok"
          ? "border-l-4 border-band bg-surface-low px-3 py-2 font-body text-body-sm text-ink"
          : "border-l-4 border-accent bg-accent-soft px-3 py-2 font-body text-body-sm text-ink"
      }
    >
      {message.text}
    </p>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className={EMPTY}>{children}</p>;
}

function Submit({ pending, children }: { pending: boolean; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <button type="submit" disabled={pending} className={BUTTON}>
      {pending ? t("admin.common.saving") : children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Login and access

function LoginView({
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

function NoAccessView({
  user,
  onLogout,
}: {
  user: AdminUser;
  onLogout: () => Promise<void>;
}) {
  const { t } = useI18n();
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-12 md:px-8">
      <section className="border border-line-strong bg-raised">
        <div className="h-1 bg-accent" />
        <div className="p-6 md:p-8">
          <span className="font-label-caps text-label-caps uppercase text-accent">
            {t("admin.noAccess.kicker")}
          </span>
          <h1 className="mt-1 font-display text-headline-md uppercase text-ink">
            {t("admin.noAccess.title")}
          </h1>
          <p className="mt-2 font-body text-body-md text-ink-muted">
            {t("admin.noAccess.introBefore")} <span className="font-mono">{user.email}</span>{" "}
            {t("admin.noAccess.introRoleBefore")} <span className="font-mono">org_admin</span>
            {t("admin.noAccess.introAfter")}
          </p>
          <p className="mt-4 border-l-4 border-gold bg-surface-low px-3 py-2 font-mono text-[12px] break-all text-ink">
            admin@liga-metropolitana.olb · olb-demo-admin
          </p>
          <button
            type="button"
            onClick={() => void onLogout()}
            className={`${BUTTON} mt-6`}
          >
            {t("admin.noAccess.logout")}
          </button>
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Forms

function SeasonForm({
  token,
  organizationId,
  onCreated,
}: {
  token: string;
  organizationId: string;
  onCreated: (season: LeagueSeason) => void;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const year = new Date().getFullYear() + 1;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage(null);
    try {
      const season = await createSeason(
        token,
        seasonPayload(
          {
            name: String(data.get("name") ?? ""),
            year: String(data.get("year") ?? ""),
            status: data.get("status") === "archived" ? "archived" : "active",
          },
          organizationId,
        ),
      );
      onCreated(season);
      setMessage({
        kind: "ok",
        text: t("admin.season.form.created", { year: season.year }),
      });
      form.reset();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <FormCard
      testId="form-season"
      kicker={t("admin.form.step", { step: 1 })}
      title={t("admin.season.form.title")}
      description={t("admin.season.form.description")}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={t("admin.season.form.name")} htmlFor="season-name">
          <input id="season-name" name="name" required maxLength={120} className={INPUT} placeholder={t("admin.season.form.namePlaceholder")} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t("admin.season.form.year")} htmlFor="season-year">
            <input
              id="season-year"
              name="year"
              type="number"
              min={1900}
              max={9999}
              required
              defaultValue={year}
              className={INPUT}
            />
          </Field>
          <Field label={t("admin.season.form.status")} htmlFor="season-status">
            <select id="season-status" name="status" defaultValue="active" className={INPUT}>
              <option value="active">{t("admin.season.status.active")}</option>
              <option value="archived">{t("admin.season.status.archived")}</option>
            </select>
          </Field>
        </div>
        <FormMessage message={message} />
        <Submit pending={pending}>{t("admin.season.form.submit")}</Submit>
      </form>
    </FormCard>
  );
}

function CompetitionForm({
  token,
  seasons,
  selectedSeasonId,
  onSeasonChange,
  onCreated,
}: {
  token: string;
  seasons: LeagueSeason[];
  selectedSeasonId: string | null;
  onSeasonChange: (id: string) => void;
  onCreated: (competition: LeagueCompetition) => void;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage(null);
    try {
      const competition = await createCompetition(
        token,
        competitionPayload({
          seasonId: String(data.get("seasonId") ?? ""),
          name: String(data.get("name") ?? ""),
          kind: data.get("kind") === "division" ? "division" : "league",
        }),
      );
      onCreated(competition);
      setMessage({
        kind: "ok",
        text: t("admin.competition.form.created", { name: competition.name }),
      });
      form.reset();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <FormCard
      testId="form-competition"
      kicker={t("admin.form.step", { step: 2 })}
      title={t("admin.competition.form.title")}
      description={t("admin.competition.form.description")}
    >
      {seasons.length === 0 ? (
        <Empty>{t("admin.competition.form.empty")}</Empty>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label={t("admin.competition.form.season")} htmlFor="competition-season">
            <select
              id="competition-season"
              name="seasonId"
              required
              value={selectedSeasonId ?? ""}
              onChange={(event) => onSeasonChange(event.target.value)}
              className={INPUT}
            >
              <option value="">{t("admin.common.select")}</option>
              {seasons.map((season) => (
                <option key={season.id} value={season.id}>
                  {season.name} ({season.year})
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("admin.competition.form.name")} htmlFor="competition-name">
            <input id="competition-name" name="name" required maxLength={120} className={INPUT} placeholder={t("admin.competition.form.namePlaceholder")} />
          </Field>
          <Field label={t("admin.competition.form.kind")} htmlFor="competition-kind">
            <select id="competition-kind" name="kind" defaultValue="league" className={INPUT}>
              <option value="league">{t("admin.competition.kind.league")}</option>
              <option value="division">{t("admin.competition.kind.division")}</option>
            </select>
          </Field>
          <FormMessage message={message} />
          <Submit pending={pending}>{t("admin.competition.form.submit")}</Submit>
        </form>
      )}
    </FormCard>
  );
}

function TeamForm({
  token,
  organizationId,
  onCreated,
}: {
  token: string;
  organizationId: string;
  onCreated: (team: AdminTeam) => void;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage(null);
    try {
      const team = await createTeam(
        token,
        teamPayload(
          {
            name: String(data.get("name") ?? ""),
            slug: String(data.get("slug") ?? ""),
            abbreviation: String(data.get("abbreviation") ?? ""),
          },
          organizationId,
        ),
      );
      onCreated(team);
      setMessage({ kind: "ok", text: t("admin.team.form.created", { name: team.name }) });
      form.reset();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <FormCard
      testId="form-team"
      kicker={t("admin.form.step", { step: 3 })}
      title={t("admin.team.form.title")}
      description={t("admin.team.form.description")}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={t("admin.team.form.name")} htmlFor="team-name">
          <input id="team-name" name="name" required maxLength={120} className={INPUT} placeholder={t("admin.team.form.namePlaceholder")} />
        </Field>
        <Field label={t("admin.team.form.slug")} htmlFor="team-slug" hint={t("admin.team.form.slugHint")}>
          <input id="team-slug" name="slug" required maxLength={80} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className={INPUT} placeholder="halcones" />
        </Field>
        <Field label={t("admin.team.form.abbreviation")} htmlFor="team-abbreviation" hint={t("admin.team.form.abbreviationHint")}>
          <input id="team-abbreviation" name="abbreviation" maxLength={16} className={INPUT} placeholder="HAL" />
        </Field>
        <FormMessage message={message} />
        <Submit pending={pending}>{t("admin.team.form.submit")}</Submit>
      </form>
    </FormCard>
  );
}

function TeamSeasonForm({
  token,
  seasons,
  competitions,
  teamOptions,
  selectedSeasonId,
  selectedCompetitionId,
  onSeasonChange,
  onCompetitionChange,
  onCreated,
}: {
  token: string;
  seasons: LeagueSeason[];
  competitions: LeagueCompetition[];
  teamOptions: { id: string; name: string }[];
  selectedSeasonId: string | null;
  selectedCompetitionId: string | null;
  onSeasonChange: (id: string) => void;
  onCompetitionChange: (id: string) => void;
  onCreated: (teamSeason: LeagueTeamSeason) => void;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const ready = seasons.length > 0 && competitions.length > 0 && teamOptions.length > 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage(null);
    try {
      const teamSeason = await createTeamSeason(
        token,
        teamSeasonPayload({
          teamId: String(data.get("teamId") ?? ""),
          seasonId: String(data.get("seasonId") ?? ""),
          competitionId: String(data.get("competitionId") ?? ""),
          name: String(data.get("name") ?? ""),
          abbreviation: String(data.get("abbreviation") ?? ""),
        }),
      );
      onCreated(teamSeason);
      setMessage({
        kind: "ok",
        text: t("admin.teamSeason.form.created", { name: teamSeason.name }),
      });
      form.reset();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <FormCard
      testId="form-team-season"
      kicker={t("admin.form.step", { step: 4 })}
      title={t("admin.teamSeason.form.title")}
      description={t("admin.teamSeason.form.description")}
    >
      {!ready ? (
        <Empty>{t("admin.teamSeason.form.empty")}</Empty>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label={t("admin.teamSeason.form.team")} htmlFor="team-season-team">
            <select id="team-season-team" name="teamId" required defaultValue="" className={INPUT}>
              <option value="">{t("admin.common.select")}</option>
              {teamOptions.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t("admin.teamSeason.form.season")} htmlFor="team-season-season">
              <select
                id="team-season-season"
                name="seasonId"
                required
                value={selectedSeasonId ?? ""}
                onChange={(event) => onSeasonChange(event.target.value)}
                className={INPUT}
              >
                <option value="">{t("admin.common.select")}</option>
                {seasons.map((season) => (
                  <option key={season.id} value={season.id}>
                    {season.name} ({season.year})
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("admin.teamSeason.form.competition")} htmlFor="team-season-competition">
              <select
                id="team-season-competition"
                name="competitionId"
                required
                value={selectedCompetitionId ?? ""}
                onChange={(event) => onCompetitionChange(event.target.value)}
                className={INPUT}
              >
                <option value="">{t("admin.common.select")}</option>
                {competitions.map((competition) => (
                  <option key={competition.id} value={competition.id}>
                    {competition.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t("admin.teamSeason.form.name")} htmlFor="team-season-name" hint={t("admin.teamSeason.form.nameHint")}>
              <input id="team-season-name" name="name" maxLength={120} className={INPUT} />
            </Field>
            <Field label={t("admin.teamSeason.form.abbreviation")} htmlFor="team-season-abbreviation">
              <input id="team-season-abbreviation" name="abbreviation" maxLength={16} className={INPUT} />
            </Field>
          </div>
          <FormMessage message={message} />
          <Submit pending={pending}>{t("admin.teamSeason.form.submit")}</Submit>
        </form>
      )}
    </FormCard>
  );
}

function PlayerForm({
  token,
  organizationId,
  onCreated,
}: {
  token: string;
  organizationId: string;
  onCreated: (player: AdminPlayer) => void;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage(null);
    try {
      const player = await createPlayer(
        token,
        playerPayload(
          {
            firstName: String(data.get("firstName") ?? ""),
            lastName: String(data.get("lastName") ?? ""),
          },
          organizationId,
        ),
      );
      onCreated(player);
      setMessage({
        kind: "ok",
        text: t("admin.player.form.created", {
          firstName: player.firstName,
          lastName: player.lastName,
        }),
      });
      form.reset();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <FormCard
      testId="form-player"
      kicker={t("admin.form.step", { step: 5 })}
      title={t("admin.player.form.title")}
      description={t("admin.player.form.description")}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t("admin.player.form.firstName")} htmlFor="player-first-name">
            <input id="player-first-name" name="firstName" required maxLength={120} className={INPUT} placeholder={t("admin.player.form.firstNamePlaceholder")} />
          </Field>
          <Field label={t("admin.player.form.lastName")} htmlFor="player-last-name">
            <input id="player-last-name" name="lastName" required maxLength={120} className={INPUT} placeholder={t("admin.player.form.lastNamePlaceholder")} />
          </Field>
        </div>
        <FormMessage message={message} />
        <Submit pending={pending}>{t("admin.player.form.submit")}</Submit>
      </form>
    </FormCard>
  );
}

function RosterForm({
  token,
  teamSeasons,
  players,
  onCreated,
}: {
  token: string;
  teamSeasons: LeagueTeamSeason[];
  players: AdminPlayer[];
  onCreated: (entry: LeagueRosterEntry) => void;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const ready = teamSeasons.length > 0 && players.length > 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage(null);
    try {
      const entry = await createRosterEntry(
        token,
        rosterEntryPayload({
          teamSeasonId: String(data.get("teamSeasonId") ?? ""),
          playerId: String(data.get("playerId") ?? ""),
          jersey: String(data.get("jersey") ?? ""),
          primaryPosition: String(data.get("primaryPosition") ?? ""),
        }),
      );
      onCreated(entry);
      setMessage({
        kind: "ok",
        text: t("admin.roster.form.created", {
          name: `${entry.firstName} ${entry.lastName}`,
        }),
      });
      form.reset();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <FormCard
      testId="form-roster"
      kicker={t("admin.form.step", { step: 6 })}
      title={t("admin.roster.form.title")}
      description={t("admin.roster.form.description")}
    >
      {!ready ? (
        <Empty>{t("admin.roster.form.empty")}</Empty>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label={t("admin.roster.form.teamSeason")} htmlFor="roster-team-season">
            <select id="roster-team-season" name="teamSeasonId" required defaultValue="" className={INPUT}>
              <option value="">{t("admin.common.select")}</option>
              {teamSeasons.map((teamSeason) => (
                <option key={teamSeason.id} value={teamSeason.id}>
                  {teamSeason.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("admin.roster.form.player")} htmlFor="roster-player">
            <select id="roster-player" name="playerId" required defaultValue="" className={INPUT}>
              <option value="">{t("admin.common.select")}</option>
              {players.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.firstName} {player.lastName}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t("admin.roster.form.jersey")} htmlFor="roster-jersey">
              <input id="roster-jersey" name="jersey" maxLength={8} className={INPUT} placeholder="27" />
            </Field>
            <Field label={t("admin.roster.form.position")} htmlFor="roster-position">
              <input id="roster-position" name="primaryPosition" maxLength={16} className={INPUT} placeholder="CF" />
            </Field>
          </div>
          <FormMessage message={message} />
          <Submit pending={pending}>{t("admin.roster.form.submit")}</Submit>
        </form>
      )}
    </FormCard>
  );
}

function GameForm({
  token,
  seasons,
  competitions,
  teamSeasons,
  selectedSeasonId,
  selectedCompetitionId,
  onSeasonChange,
  onCompetitionChange,
  onCreated,
}: {
  token: string;
  seasons: LeagueSeason[];
  competitions: LeagueCompetition[];
  teamSeasons: LeagueTeamSeason[];
  selectedSeasonId: string | null;
  selectedCompetitionId: string | null;
  onSeasonChange: (id: string) => void;
  onCompetitionChange: (id: string) => void;
  onCreated: (game: LeagueGame) => void;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const ready = competitions.length > 0 && teamSeasons.length >= 2;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage(null);
    try {
      const game = await createGame(
        token,
        gamePayload({
          seasonId: String(data.get("seasonId") ?? ""),
          competitionId: String(data.get("competitionId") ?? ""),
          homeTeamSeasonId: String(data.get("homeTeamSeasonId") ?? ""),
          awayTeamSeasonId: String(data.get("awayTeamSeasonId") ?? ""),
          scheduledStart: String(data.get("scheduledStart") ?? ""),
          venue: String(data.get("venue") ?? ""),
        }),
      );
      onCreated(game);
      setMessage({
        kind: "ok",
        text: t("admin.game.form.created", {
          home: game.homeTeam,
          away: game.awayTeam,
        }),
      });
      form.reset();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <FormCard
      testId="form-game"
      kicker={t("admin.form.step", { step: 7 })}
      title={t("admin.game.form.title")}
      description={t("admin.game.form.description")}
    >
      {!ready ? (
        <Empty>{t("admin.game.form.empty")}</Empty>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t("admin.game.form.season")} htmlFor="game-season">
              <select
                id="game-season"
                name="seasonId"
                required
                value={selectedSeasonId ?? ""}
                onChange={(event) => onSeasonChange(event.target.value)}
                className={INPUT}
              >
                <option value="">{t("admin.common.select")}</option>
                {seasons.map((season) => (
                  <option key={season.id} value={season.id}>
                    {season.name} ({season.year})
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("admin.game.form.competition")} htmlFor="game-competition">
              <select
                id="game-competition"
                name="competitionId"
                required
                value={selectedCompetitionId ?? ""}
                onChange={(event) => onCompetitionChange(event.target.value)}
                className={INPUT}
              >
                <option value="">{t("admin.common.select")}</option>
                {competitions.map((competition) => (
                  <option key={competition.id} value={competition.id}>
                    {competition.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t("admin.game.form.home")} htmlFor="game-home">
              <select id="game-home" name="homeTeamSeasonId" required defaultValue="" className={INPUT}>
                <option value="">{t("admin.common.select")}</option>
                {teamSeasons.map((teamSeason) => (
                  <option key={teamSeason.id} value={teamSeason.id}>
                    {teamSeason.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("admin.game.form.away")} htmlFor="game-away">
              <select id="game-away" name="awayTeamSeasonId" required defaultValue="" className={INPUT}>
                <option value="">{t("admin.common.select")}</option>
                {teamSeasons.map((teamSeason) => (
                  <option key={teamSeason.id} value={teamSeason.id}>
                    {teamSeason.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t("admin.game.form.start")} htmlFor="game-start">
              <input id="game-start" name="scheduledStart" type="datetime-local" className={INPUT} />
            </Field>
            <Field label={t("admin.game.form.venue")} htmlFor="game-venue">
              <input id="game-venue" name="venue" maxLength={200} className={INPUT} placeholder={t("admin.game.form.venuePlaceholder")} />
            </Field>
          </div>
          <FormMessage message={message} />
          <Submit pending={pending}>{t("admin.game.form.submit")}</Submit>
        </form>
      )}
    </FormCard>
  );
}

const SMALL_BUTTON =
  "inline-flex min-h-9 items-center justify-center border border-line-strong px-3 font-label-caps text-label-caps uppercase text-ink transition-colors hover:border-band disabled:cursor-not-allowed disabled:opacity-60";
const SMALL_DANGER =
  "inline-flex min-h-9 items-center justify-center border border-line-strong px-3 font-label-caps text-label-caps uppercase text-accent transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-60";

function GameRow({
  token,
  game,
  onChanged,
}: {
  token: string;
  game: LeagueGame;
  onChanged: () => void;
}) {
  const { locale, t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [scheduledStart, setScheduledStart] = useState(
    toDateTimeLocalValue(game.scheduledStart),
  );
  const [venue, setVenue] = useState(game.venue ?? "");

  function beginEdit() {
    setScheduledStart(toDateTimeLocalValue(game.scheduledStart));
    setVenue(game.venue ?? "");
    setMessage(null);
    setConfirming(false);
    setEditing(true);
  }

  function beginCancel() {
    setMessage(null);
    setEditing(false);
    setConfirming(true);
  }

  async function handleReschedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      await updateGame(
        token,
        game.id,
        gameReschedulePayload({ scheduledStart, venue }),
      );
      setEditing(false);
      setMessage({ kind: "ok", text: t("admin.game.row.rescheduled") });
      onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleCancel() {
    setPending(true);
    setMessage(null);
    try {
      await deleteGame(token, game.id);
      setConfirming(false);
      onChanged();
    } catch (error) {
      setConfirming(false);
      setMessage({
        kind: "error",
        text:
          error instanceof AdminApiError && error.status === 409
            ? gameDeleteErrorMessage(error.detail, t)
            : errorText(error, t),
      });
    } finally {
      setPending(false);
    }
  }

  const scheduled = game.status === "scheduled";

  return (
    <li
      data-testid={`game-row-${game.id}`}
      className="border-b border-line py-3 last:border-b-0"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="font-body text-body-sm text-ink">
            {game.awayTeam} @ {game.homeTeam}
          </div>
          <div className="mt-0.5 font-label-caps text-label-caps uppercase text-ink-muted">
            {[
              gameStatusLabel(game.status, t),
              formatTimestamp(game.scheduledStart, LOCALE_TAG[locale]),
              game.venue,
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
          <div className="mt-0.5 truncate font-mono text-[11px] text-ink-muted" title={game.id}>
            {game.id}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 md:shrink-0">
          <Link href={scoreGamePath(game.id)} className={SMALL_BUTTON}>
            {t("admin.game.row.score")}
          </Link>
          {scheduled && !editing && !confirming ? (
            <>
              <button type="button" className={SMALL_BUTTON} onClick={beginEdit}>
                {t("admin.game.row.reschedule")}
              </button>
              <button type="button" className={SMALL_DANGER} onClick={beginCancel}>
                {t("admin.game.row.cancel")}
              </button>
            </>
          ) : null}
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleReschedule} className="mt-3 border-t border-line pt-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t("admin.game.row.newStart")} htmlFor={`game-${game.id}-start`}>
              <input
                id={`game-${game.id}-start`}
                type="datetime-local"
                step={1}
                required
                value={scheduledStart}
                onChange={(event) => setScheduledStart(event.target.value)}
                className={INPUT}
              />
            </Field>
            <Field label={t("admin.game.row.newVenue")} htmlFor={`game-${game.id}-venue`}>
              <input
                id={`game-${game.id}-venue`}
                maxLength={200}
                value={venue}
                onChange={(event) => setVenue(event.target.value)}
                className={INPUT}
                placeholder={t("admin.game.row.venuePlaceholder")}
              />
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="submit" disabled={pending} className={SMALL_BUTTON}>
              {pending ? t("admin.common.saving") : t("admin.common.saveChanges")}
            </button>
            <button
              type="button"
              disabled={pending}
              className={SMALL_BUTTON}
              onClick={() => {
                setEditing(false);
                setMessage(null);
              }}
            >
              {t("admin.common.discard")}
            </button>
          </div>
        </form>
      ) : null}

      {confirming ? (
        <div
          role="alert"
          className="mt-3 border-l-4 border-accent bg-accent-soft px-3 py-2"
        >
          <p className="font-body text-body-sm text-ink">
            {t("admin.game.row.cancelConfirm")}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              className={SMALL_DANGER}
              onClick={() => void handleCancel()}
            >
              {pending
                ? t("admin.game.row.cancelling")
                : t("admin.game.row.cancelYes")}
            </button>
            <button
              type="button"
              disabled={pending}
              className={SMALL_BUTTON}
              onClick={() => setConfirming(false)}
            >
              {t("admin.common.no")}
            </button>
          </div>
        </div>
      ) : null}

      {message ? (
        <div className="mt-3">
          <FormMessage message={message} />
        </div>
      ) : null}
    </li>
  );
}

// ---------------------------------------------------------------------------
// Console

export function AdminConsole() {
  const { t } = useI18n();
  const [phase, setPhase] = useState<Phase>("booting");
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [memberships, setMemberships] = useState<AdminMembership[]>([]);
  const [organizations, setOrganizations] = useState<AdminOrganization[]>([]);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [seasons, setSeasons] = useState<LeagueSeason[]>([]);
  const [competitions, setCompetitions] = useState<LeagueCompetition[]>([]);
  const [teamSeasons, setTeamSeasons] = useState<LeagueTeamSeason[]>([]);
  const [games, setGames] = useState<LeagueGame[]>([]);
  const [teams, setTeams] = useState<AdminTeam[]>([]);
  const [players, setPlayers] = useState<AdminPlayer[]>([]);
  const [rosters, setRosters] = useState<Record<string, LeagueRosterEntry[]>>({});
  const [rosterIdentified, setRosterIdentified] = useState<Record<string, boolean>>({});
  const [selectedSeasonId, setSelectedSeasonId] = useState<string | null>(null);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string | null>(null);
  const [gamesReload, setGamesReload] = useState(0);
  const [rosterReload, setRosterReload] = useState(0);
  const [catalogReload, setCatalogReload] = useState(0);
  const [organizationUserCount, setOrganizationUserCount] = useState(0);

  const applyIdentity = useCallback(
    (nextToken: string, nextUser: AdminUser, nextMemberships: AdminMembership[]) => {
      const admin = orgAdminMemberships(nextMemberships);
      setToken(nextToken);
      setUser(nextUser);
      setMemberships(nextMemberships);
      setOrganizationId(admin[0]?.scopeId ?? null);
      setPhase(admin.length > 0 ? "ready" : "no-access");
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    const stored = window.localStorage.getItem(ADMIN_TOKEN_KEY);
    if (!stored) {
      setPhase("login");
      return;
    }
    me(stored)
      .then((identity) => {
        if (cancelled) return;
        applyIdentity(stored, identity.user, identity.memberships);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof AdminApiError && error.status === 401) {
          window.localStorage.removeItem(ADMIN_TOKEN_KEY);
        }
        setBootError(errorText(error, t));
        setPhase("login");
      });
    return () => {
      cancelled = true;
    };
  }, [applyIdentity]);

  useEffect(() => {
    if (phase !== "ready") return;
    listOrganizations()
      .then(setOrganizations)
      .catch(() => setOrganizations([]));
  }, [phase]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    listUsers(token)
      .then((rows) => {
        if (!cancelled) setOrganizationUserCount(rows.length);
      })
      .catch(() => {
        if (!cancelled) setOrganizationUserCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!token || !organizationId) return;
    let cancelled = false;
    setTeams([]);
    setPlayers([]);
    setRosters({});
    setSeasons([]);
    setCompetitions([]);
    setTeamSeasons([]);
    setGames([]);
    setSelectedSeasonId(null);
    setSelectedCompetitionId(null);
    listSeasons(organizationId)
      .then((rows) => {
        if (cancelled) return;
        setSeasons(rows);
        setSelectedSeasonId(
          rows.find((season) => season.status === "active")?.id ?? rows[0]?.id ?? null,
        );
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(errorText(error, t));
      });
    return () => {
      cancelled = true;
    };
  }, [token, organizationId]);

  useEffect(() => {
    if (!token || !organizationId) return;
    let cancelled = false;
    Promise.all([
      listOrganizationTeams(token, organizationId),
      listOrganizationPlayers(token, organizationId),
    ])
      .then(([teamRows, playerRows]) => {
        if (cancelled) return;
        setTeams(teamRows);
        setPlayers(playerRows);
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(errorText(error, t));
      });
    return () => {
      cancelled = true;
    };
  }, [token, organizationId, catalogReload]);

  useEffect(() => {
    if (!token || !selectedSeasonId) {
      setCompetitions([]);
      setSelectedCompetitionId(null);
      return;
    }
    let cancelled = false;
    setLoadError(null);
    listCompetitions(selectedSeasonId)
      .then((rows) => {
        if (cancelled) return;
        setCompetitions(rows);
        setSelectedCompetitionId((current) =>
          current && rows.some((row) => row.id === current) ? current : (rows[0]?.id ?? null),
        );
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setCompetitions([]);
        setSelectedCompetitionId(null);
        setLoadError(errorText(error, t));
      });
    return () => {
      cancelled = true;
    };
  }, [token, selectedSeasonId]);

  useEffect(() => {
    if (!token || !selectedCompetitionId) {
      setTeamSeasons([]);
      return;
    }
    let cancelled = false;
    listTeamSeasons(selectedCompetitionId)
      .then((rows) => {
        if (!cancelled) setTeamSeasons(rows);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setTeamSeasons([]);
        setLoadError(errorText(error, t));
      });
    return () => {
      cancelled = true;
    };
  }, [token, selectedCompetitionId]);

  useEffect(() => {
    if (!token || teamSeasons.length === 0) {
      setRosters({});
      setRosterIdentified({});
      return;
    }
    let cancelled = false;
    Promise.all(
      teamSeasons.map((teamSeason) => getTeamSeason(token, teamSeason.id)),
    )
      .then((views) => {
        if (cancelled) return;
        const next: Record<string, LeagueRosterEntry[]> = {};
        const identified: Record<string, boolean> = {};
        for (const view of views) {
          next[view.teamSeason.id] = view.roster;
          identified[view.teamSeason.id] = view.identified;
        }
        setRosters(next);
        setRosterIdentified(identified);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setRosters({});
        setRosterIdentified({});
        setLoadError(errorText(error, t));
      });
    return () => {
      cancelled = true;
    };
  }, [token, teamSeasons, rosterReload]);

  useEffect(() => {
    if (!token || !selectedSeasonId) {
      setGames([]);
      return;
    }
    let cancelled = false;
    listGames(selectedSeasonId)
      .then((rows) => {
        if (!cancelled) setGames(rows);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setGames([]);
        setLoadError(errorText(error, t));
      });
    return () => {
      cancelled = true;
    };
  }, [token, selectedSeasonId, gamesReload]);

  async function handleLogin(email: string, password: string) {
    const session = await login(email, password);
    window.localStorage.setItem(ADMIN_TOKEN_KEY, session.token);
    setBootError(null);
    applyIdentity(session.token, session.user, session.memberships);
  }

  async function handleLogout() {
    if (token) {
      await logout(token).catch(() => undefined);
    }
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken(null);
    setUser(null);
    setMemberships([]);
    setOrganizationId(null);
    setSeasons([]);
    setCompetitions([]);
    setTeamSeasons([]);
    setGames([]);
    setTeams([]);
    setPlayers([]);
    setRosters({});
    setSelectedSeasonId(null);
    setSelectedCompetitionId(null);
    setLoadError(null);
    setPhase("login");
  }

  function handleSeasonChange(id: string) {
    if (!shouldReloadSeason(selectedSeasonId, id)) return;
    setSelectedSeasonId(id);
    setSelectedCompetitionId(null);
    setCompetitions([]);
    setTeamSeasons([]);
    setGames([]);
  }

  async function refreshSeasons(preferredId?: string) {
    if (!organizationId) return;
    try {
      const rows = await listSeasons(organizationId);
      setSeasons(rows);
      const next =
        preferredId && rows.some((row) => row.id === preferredId)
          ? preferredId
          : (rows.find((row) => row.status === "active")?.id ?? rows[0]?.id ?? null);
      setSelectedSeasonId(next);
    } catch (error) {
      setLoadError(errorText(error, t));
    }
  }

  async function refreshCompetitions(seasonId: string, preferredId?: string) {
    try {
      const rows = await listCompetitions(seasonId);
      setCompetitions(rows);
      const next =
        preferredId && rows.some((row) => row.id === preferredId)
          ? preferredId
          : (rows[0]?.id ?? null);
      setSelectedCompetitionId(next);
    } catch (error) {
      setLoadError(errorText(error, t));
    }
  }

  async function refreshTeamSeasons(competitionId: string) {
    try {
      setTeamSeasons(await listTeamSeasons(competitionId));
      setRosterReload((value) => value + 1);
    } catch (error) {
      setLoadError(errorText(error, t));
    }
  }

  async function refreshCatalog(): Promise<void> {
    setCatalogReload((value) => value + 1);
  }

  /** Reloads every list after an import, keeping the current selection when possible. */
  async function refreshAfterImport(): Promise<void> {
    if (!organizationId) return;
    try {
      const seasonRows = await listSeasons(organizationId);
      setSeasons(seasonRows);
      const nextSeason =
        selectedSeasonId && seasonRows.some((row) => row.id === selectedSeasonId)
          ? selectedSeasonId
          : (seasonRows.find((row) => row.status === "active")?.id ??
            seasonRows[0]?.id ??
            null);
      setSelectedSeasonId(nextSeason);
      setCatalogReload((value) => value + 1);

      if (!nextSeason) {
        setCompetitions([]);
        setTeamSeasons([]);
        setRosters({});
        setGames([]);
        return;
      }

      const competitionRows = await listCompetitions(nextSeason);
      setCompetitions(competitionRows);
      const nextCompetition =
        selectedCompetitionId &&
        competitionRows.some((row) => row.id === selectedCompetitionId)
          ? selectedCompetitionId
          : (competitionRows[0]?.id ?? null);
      setSelectedCompetitionId(nextCompetition);

      if (!nextCompetition) {
        setTeamSeasons([]);
        setRosters({});
      } else {
        setTeamSeasons(await listTeamSeasons(nextCompetition));
        setRosterReload((value) => value + 1);
      }
      setGames(await listGames(nextSeason));
    } catch (error) {
      setLoadError(errorText(error, t));
    }
  }

  if (phase === "booting") {
    return (
      <div className="mx-auto w-full max-w-[1440px] px-4 py-16 md:px-8">
        <p className="font-body text-body-md text-ink-muted">{t("admin.session.checking")}</p>
      </div>
    );
  }

  if (phase === "login") {
    return <LoginView initialError={bootError} onLogin={handleLogin} />;
  }

  if (phase === "no-access" && user) {
    return <NoAccessView user={user} onLogout={handleLogout} />;
  }

  const orgMemberships = orgAdminMemberships(memberships);
  const organization =
    organizations.find((row) => row.id === organizationId) ?? null;
  const knownTeamMap = new Map<string, string>();
  for (const teamSeason of teamSeasons) knownTeamMap.set(teamSeason.teamId, teamSeason.teamName);
  for (const team of teams) knownTeamMap.set(team.id, team.name);
  const teamOptions = [...knownTeamMap.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <section className="bg-band text-band-ink">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-accent px-2 py-1 font-label-caps text-label-caps uppercase text-band-ink">
              {t("admin.console.badge")}
            </span>
            <span className="font-label-caps text-label-caps uppercase text-band-muted">
              org_admin · {user?.email}
            </span>
          </div>
          <h1 className="mt-4 font-display text-display-hero-mobile uppercase sm:text-display-hero">
            {t("admin.console.title")}
          </h1>
          <p className="mt-4 max-w-3xl font-body text-body-md text-band-muted">
            {t("admin.console.description")}
          </p>
          <div className="mt-6 flex flex-wrap items-end gap-4">
            {orgMemberships.length > 1 ? (
              <label className="flex flex-col gap-1.5">
                <span className="font-label-caps text-label-caps uppercase text-band-muted">
                  {t("admin.console.organization")}
                </span>
                <select
                  value={organizationId ?? ""}
                  onChange={(event) => setOrganizationId(event.target.value)}
                  className="min-h-12 border border-band-muted bg-band px-3 font-body text-body-md text-band-ink outline-none focus:border-gold"
                >
                  {orgMemberships.map((membership) => (
                    <option key={membership.id} value={membership.scopeId}>
                      {organizations.find((row) => row.id === membership.scopeId)?.name ??
                        membership.scopeId}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div>
                <div className="font-label-caps text-label-caps uppercase text-band-muted">
                  {t("admin.console.organization")}
                </div>
                <div className="mt-1 font-body text-body-md text-band-ink">
                  {organization?.name ?? organizationId ?? "—"}
                </div>
              </div>
            )}
            <div>
              <div className="font-label-caps text-label-caps uppercase text-band-muted">
                {t("admin.console.seasons")}
              </div>
              <div className="mt-1 font-tabular-stats text-tabular-stats">{seasons.length}</div>
            </div>
            <div>
              <div className="font-label-caps text-label-caps uppercase text-band-muted">
                {t("admin.console.competitions")}
              </div>
              <div className="mt-1 font-tabular-stats text-tabular-stats">
                {competitions.length}
              </div>
            </div>
            <div>
              <div className="font-label-caps text-label-caps uppercase text-band-muted">
                {t("admin.console.enrollments")}
              </div>
              <div className="mt-1 font-tabular-stats text-tabular-stats">
                {teamSeasons.length}
              </div>
            </div>
            <Link
              href="/admin/users"
              className="ml-auto inline-flex min-h-12 items-center border border-band-muted px-4 font-label-caps text-label-caps uppercase text-band-ink transition-colors hover:border-gold"
            >
              {t("admin.console.usersLink")}
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="min-h-12 border border-band-muted px-4 font-label-caps text-label-caps uppercase text-band-ink transition-colors hover:border-gold"
            >
              {t("admin.console.logout")}
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
        {loadError ? (
          <div className="mb-6 border-l-4 border-accent bg-accent-soft px-4 py-3 font-body text-body-sm text-ink">
            {loadError}
          </div>
        ) : null}

        {token && organizationId ? (
          <>
            <OnboardingChecklist
              data={{
                seasons: seasons.length,
                competitions: competitions.length,
                teamSeasons: teamSeasons.map((teamSeason) => ({
                  id: teamSeason.id,
                  rosterCount: rosters[teamSeason.id]?.length ?? 0,
                })),
                games: games.length,
                additionalUsers: Math.max(0, organizationUserCount - 1),
              }}
            />
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
              <div className="space-y-6">
                <SeasonForm
                  token={token}
                  organizationId={organizationId}
                  onCreated={(season) => {
                    setSelectedSeasonId(season.id);
                    void refreshSeasons(season.id);
                  }}
                />
                <SeasonCatalog
                  token={token}
                  seasons={seasons}
                  onChanged={() => refreshSeasons(selectedSeasonId ?? undefined)}
                />
              </div>
              <div className="space-y-6">
                <CompetitionForm
                  token={token}
                  seasons={seasons}
                  selectedSeasonId={selectedSeasonId}
                  onSeasonChange={handleSeasonChange}
                  onCreated={(competition) => {
                    setSelectedCompetitionId(competition.id);
                    void refreshCompetitions(competition.seasonId, competition.id);
                  }}
                />
                <CompetitionCatalog
                  token={token}
                  competitions={competitions}
                  onChanged={() => {
                    if (selectedSeasonId) {
                      void refreshCompetitions(
                        selectedSeasonId,
                        selectedCompetitionId ?? undefined,
                      );
                    }
                  }}
                />
              </div>
              <div className="space-y-6">
                <TeamForm
                  token={token}
                  organizationId={organizationId}
                  onCreated={(team) => {
                    setTeams((current) => [...current.filter((row) => row.id !== team.id), team]);
                  }}
                />
                <TeamCatalog token={token} teams={teams} onChanged={refreshCatalog} />
              </div>
              <div className="space-y-6">
                <TeamSeasonForm
                  token={token}
                  seasons={seasons}
                  competitions={competitions}
                  teamOptions={teamOptions}
                  selectedSeasonId={selectedSeasonId}
                  selectedCompetitionId={selectedCompetitionId}
                  onSeasonChange={handleSeasonChange}
                  onCompetitionChange={setSelectedCompetitionId}
                  onCreated={(teamSeason) => {
                    if (teamSeason.competitionId) {
                      void refreshTeamSeasons(teamSeason.competitionId);
                    }
                  }}
                />
                <TeamSeasonCatalog
                  token={token}
                  teamSeasons={teamSeasons}
                  competitions={competitions}
                  onChanged={() => {
                    if (selectedCompetitionId) {
                      void refreshTeamSeasons(selectedCompetitionId);
                    }
                  }}
                />
              </div>
              <div className="space-y-6">
                <PlayerForm
                  token={token}
                  organizationId={organizationId}
                  onCreated={(player) => {
                    setPlayers((current) => [
                      ...current.filter((row) => row.id !== player.id),
                      player,
                    ]);
                  }}
                />
                <PlayerCatalog token={token} players={players} onChanged={refreshCatalog} />
              </div>
              <div className="space-y-6">
                <RosterForm
                  token={token}
                  teamSeasons={teamSeasons}
                  players={players}
                  onCreated={() => setRosterReload((value) => value + 1)}
                />
              </div>
              <div className="space-y-6">
                <GameForm
                  token={token}
                  seasons={seasons}
                  competitions={competitions}
                  teamSeasons={teamSeasons}
                  selectedSeasonId={selectedSeasonId}
                  selectedCompetitionId={selectedCompetitionId}
                  onSeasonChange={handleSeasonChange}
                  onCompetitionChange={setSelectedCompetitionId}
                  onCreated={() => {
                    setGamesReload((value) => value + 1);
                  }}
                />
              </div>
  
              <div className="xl:col-span-2">
                <RosterCatalog
                  token={token}
                  teamSeasons={teamSeasons}
                  rosters={rosters}
                  identified={rosterIdentified}
                  onChanged={() => {
                    if (selectedCompetitionId) {
                      void refreshTeamSeasons(selectedCompetitionId);
                    } else {
                      setRosterReload((value) => value + 1);
                    }
                  }}
                />
              </div>
  
              <div className="xl:col-span-2">
                <TransferPanel
                  token={token}
                  organizationSlug={organization?.slug ?? ""}
                  seasons={seasons}
                  selectedSeasonId={selectedSeasonId}
                  canExportIdentified={orgMemberships.some(
                    (membership) => membership.scopeId === organizationId,
                  )}
                  onImported={refreshAfterImport}
                />
              </div>

              <div className="xl:col-span-2">
                <RedactionPanel token={token} />
              </div>
  
              <section
                id="list-games"
                data-testid="list-games"
                className="border border-line-strong bg-raised p-5 md:p-6 xl:col-span-2"
              >
                <h2 className="font-display text-headline-sm uppercase text-ink">
                  {t("admin.games.title")}
                </h2>
                {games.length === 0 ? (
                  <div className="mt-4">
                    <Empty>{t("admin.games.empty")}</Empty>
                  </div>
                ) : (
                  <ul className="mt-4">
                    {games.map((game) => (
                      <GameRow
                        key={game.id}
                        token={token}
                        game={game}
                        onChanged={() => setGamesReload((value) => value + 1)}
                      />
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
