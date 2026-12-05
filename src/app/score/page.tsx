"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { useAuth } from "@/components/scorer/auth-provider";
import { DeleteOfflineData } from "@/components/scorer/delete-offline-data";
import { GameCard } from "@/components/scorer/game-card";
import { LoginCard } from "@/components/scorer/login-card";
import { ScorerShell } from "@/components/scorer/scorer-shell";
import {
  apiErrorLabel,
  getGameState,
  listCompetitions,
  listGameEvents,
  listGames,
  listSeasonGames,
  listSeasons,
  listTeams,
  prepareLeagueGame,
  scheduledGamesForMemberships,
  toLocalGame,
  type ApiGame,
  type LeagueGame,
  type Season,
  type TeamSeason,
} from "@/lib/scorer/api";
import {
  localGameStatus,
  localGameStatusLabel,
  remoteGameStatus,
  remoteGameStatusLabel,
  type LocalGameStatus,
  type RemoteGameStatus,
} from "@/lib/scorer/game-status";
import { APP_TIME_ZONE, LOCALE_TAG } from "@/lib/i18n/config";
import { localStore } from "@/lib/scorer/store";
import {
  exportLocalBundle,
  importLocalBundle,
  INVALID_BUNDLE,
} from "@/lib/scorer/transfer";
import type { LocalGame } from "@/lib/scorer/types";

interface LocalRow {
  game: LocalGame;
  status: LocalGameStatus;
}

interface RemoteRow {
  game: ApiGame;
  status: RemoteGameStatus;
}

function formatSchedule(value: string | null, localeTag: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(localeTag, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: APP_TIME_ZONE,
  }).format(date);
}

function leagueMeta(game: LeagueGame, localeTag: string): string | null {
  return [game.venue, formatSchedule(game.scheduledStart, localeTag)].filter(Boolean).join(" · ") || null;
}

export default function Home() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const localeTag = LOCALE_TAG[locale];
  const { user, memberships, loading: authLoading } = useAuth();

  const [localGames, setLocalGames] = useState<LocalRow[]>([]);
  const [localError, setLocalError] = useState<string | null>(null);
  const [loadingLocal, setLoadingLocal] = useState(true);

  const [remoteGames, setRemoteGames] = useState<RemoteRow[]>([]);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(true);

  const [leagueGames, setLeagueGames] = useState<LeagueGame[]>([]);
  const [leagueTeams, setLeagueTeams] = useState<TeamSeason[]>([]);
  const [leagueSeason, setLeagueSeason] = useState<Season | null>(null);
  const [leagueError, setLeagueError] = useState<string | null>(null);
  const [leagueNotice, setLeagueNotice] = useState<string | null>(null);
  const [loadingLeague, setLoadingLeague] = useState(true);

  const [preparing, setPreparing] = useState<string | null>(null);
  const [transferNotice, setTransferNotice] = useState<string | null>(null);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const importInput = useRef<HTMLInputElement>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const loadLocal = useCallback(async () => {
    try {
      const store = localStore();
      const games = await store.listGames();
      const rows = await Promise.all(
        games.map(async (game) => ({
          game,
          status: localGameStatus(game, await store.listEvents(game.id)),
        })),
      );
      if (!mounted.current) return;
      rows.sort((a, b) => b.game.createdAt.localeCompare(a.game.createdAt));
      setLocalGames(rows);
    } catch {
      if (mounted.current) {
        setLocalError(t("scorer.home.local.error"));
      }
    } finally {
      if (mounted.current) setLoadingLocal(false);
    }
  }, [t]);

  const loadRemote = useCallback(async () => {
    try {
      const games = await listGames();
      const rows = await Promise.all(
        games.map(async (game): Promise<RemoteRow> => {
          try {
            const state = await getGameState(game.id);
            return { game, status: remoteGameStatus(state) };
          } catch {
            // The list is still useful when the state endpoint fails; the
            // card falls back to the last sequence number it already has.
            return { game, status: game.lastSeq > 0 ? "live" : "scheduled" };
          }
        }),
      );
      if (!mounted.current) return;
      // Only scheduled games can be prepared: preparing imports the record but
      // not the event log, so a live or final game would restart from empty.
      setRemoteGames(rows.filter((row) => row.status === "scheduled"));
    } catch (error) {
      if (!mounted.current) return;
      setRemoteGames([]);
      setRemoteError(apiErrorLabel(error, t) ?? t("scorer.home.server.error"));
    } finally {
      if (mounted.current) setLoadingRemote(false);
    }
  }, [t]);

  const loadLeague = useCallback(async () => {
    try {
      const seasons = await listSeasons();
      const season =
        seasons.find((entry) => entry.status === "active") ?? seasons[0] ?? null;

      if (!season) {
        if (!mounted.current) return;
        setLeagueSeason(null);
        setLeagueGames([]);
        setLeagueTeams([]);
        setLeagueNotice(t("scorer.home.league.noSeasons"));
        return;
      }

      const competitions = await listCompetitions(season.id);
      const teamGroups = await Promise.all(
        competitions.map((competition) => listTeams(competition.id)),
      );
      const games = await listSeasonGames(season.id);
      if (!mounted.current) return;

      const visible = scheduledGamesForMemberships(
        games,
        memberships,
        season.organizationId,
      );
      const scheduled = games.filter((game) => game.status === "scheduled");

      setLeagueSeason(season);
      setLeagueTeams(teamGroups.flat());
      setLeagueGames(visible);
      setLeagueNotice(
        visible.length > 0
          ? null
          : scheduled.length > 0
            ? t("scorer.home.league.noMyGames")
            : t("scorer.home.league.noneScheduled"),
      );
    } catch (error) {
      if (!mounted.current) return;
      setLeagueGames([]);
      setLeagueTeams([]);
      setLeagueSeason(null);
      setLeagueError(apiErrorLabel(error, t) ?? t("scorer.home.league.error"));
    } finally {
      if (mounted.current) setLoadingLeague(false);
    }
  }, [memberships, t]);

  useEffect(() => {
    // Defer to a microtask so the effect only subscribes; the loaders update
    // state from their async continuations.
    void Promise.resolve().then(() => {
      void loadLocal();
      void loadRemote();
    });
  }, [loadLocal, loadRemote]);

  useEffect(() => {
    if (!user) return;
    void Promise.resolve().then(loadLeague);
  }, [loadLeague, user]);

  function refreshLocal(): void {
    setLoadingLocal(true);
    setLocalError(null);
    void loadLocal();
  }

  function refreshRemote(): void {
    setLoadingRemote(true);
    setRemoteError(null);
    void loadRemote();
  }

  function refreshLeague(): void {
    if (!user) return;
    setLoadingLeague(true);
    setLeagueError(null);
    setLeagueNotice(null);
    void loadLeague();
  }

  async function exportGames(): Promise<void> {
    setTransferNotice(null);
    setTransferError(null);
    try {
      const bundle = await exportLocalBundle();
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `olb-local-games-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setTransferNotice(
        t(
          bundle.games.length === 1
            ? "scorer.home.transfer.exported.one"
            : "scorer.home.transfer.exported.other",
          { count: bundle.games.length },
        ),
      );
    } catch {
      setTransferError(t("scorer.home.transfer.errorExport"));
    }
  }

  async function importGames(file: File): Promise<void> {
    setImporting(true);
    setTransferNotice(null);
    setTransferError(null);
    try {
      let parsed: unknown;
      try {
        parsed = JSON.parse(await file.text());
      } catch {
        throw new Error(INVALID_BUNDLE);
      }

      const summary = await importLocalBundle(parsed);
      const gamesWord = t(
        summary.games === 1
          ? "scorer.home.transfer.games.one"
          : "scorer.home.transfer.games.other",
      );
      const eventsWord = t(
        summary.events === 1
          ? "scorer.home.transfer.events.one"
          : "scorer.home.transfer.events.other",
      );
      setTransferNotice(
        t("scorer.home.transfer.imported", {
          games: summary.games,
          gamesWord,
          events: summary.events,
          eventsWord,
          skipped: summary.skipped,
        }),
      );
      await loadLocal();
    } catch (error) {
      const message = error instanceof Error ? error.message.trim() : "";
      setTransferError(
        message === INVALID_BUNDLE
          ? t("scorer.home.transfer.invalidFile")
          : message !== ""
            ? message
            : t("scorer.home.transfer.errorImport"),
      );
    } finally {
      if (mounted.current) setImporting(false);
      if (importInput.current) importInput.current.value = "";
    }
  }

  async function prepare(game: ApiGame): Promise<void> {
    setPreparing(game.id);
    try {
      const store = localStore();
      const existing = await store.getGame(game.id);
      if (!existing) {
        // A remote game may have been configured with non-default rules. The
        // event log is the source: `rulesFor` reads the applied `game.start`.
        // A failed or redacted fetch still prepares the game with its local
        // defaults so the scorer can open it offline.
        const log = await listGameEvents(game.id).catch(() => null);
        const events = log?.projection === "full" ? log.events : [];
        await store.putGame(toLocalGame(game, events));
      }
      router.push(`/score/${game.id}`);
    } catch {
      setRemoteError(t("scorer.home.prepareError"));
      setPreparing(null);
    }
  }

  async function prepareLeague(game: LeagueGame): Promise<void> {
    setPreparing(game.id);
    try {
      const prepared = await prepareLeagueGame(game.id);
      const store = localStore();
      const existing = await store.getGame(game.id);
      // Keep the lineups and rules this device already edited; the league
      // metadata and rosters come from the server.
      const merged: LocalGame = existing
        ? { ...prepared, lineups: existing.lineups, rules: existing.rules }
        : prepared;
      await store.putGame(merged);
      router.push(`/score/${game.id}`);
    } catch (error) {
      setLeagueError(apiErrorLabel(error, t) ?? t("scorer.home.prepareError"));
      setPreparing(null);
    }
  }

  // A signed-in user sees the league section only. The legacy server list is
  // for anonymous devices and would otherwise repeat every scheduled game.
  const showLegacy = !user;
  const empty =
    localGames.length === 0 &&
    leagueGames.length === 0 &&
    (!showLegacy || remoteGames.length === 0);

  return (
    <ScorerShell
      title={t("scorer.home.title")}
      subtitle={t("scorer.home.subtitle")}
      actions={
        <Link
          href="/score/new"
          className="inline-flex min-h-12 items-center justify-center rounded-none border border-accent bg-accent px-space-lg font-label-caps text-label-caps uppercase text-band-ink hover:bg-band"
        >
          {t("scorer.home.newGame")}
        </Link>
      }
    >
      <div className="space-y-space-xl">
        {!authLoading && !user ? <LoginCard /> : null}

        <section aria-labelledby="local-heading">
          <div className="mb-space-sm flex items-end justify-between gap-space-md">
            <h2
              id="local-heading"
              className="font-display text-headline-sm text-ink"
            >
              {t("scorer.home.local.title")}
            </h2>
            <span className="font-label-caps text-label-caps uppercase text-ink-muted">
              {t("scorer.home.local.badge")}
            </span>
          </div>

          {loadingLocal ? (
            <p className="border border-line bg-raised px-space-md py-space-md font-body text-body-md text-ink-muted">
              {t("scorer.home.local.loading")}
            </p>
          ) : localError ? (
            <div className="border border-line-strong bg-raised px-space-md py-space-md">
              <p className="font-body text-body-md text-ink">{localError}</p>
              <button
                type="button"
                onClick={refreshLocal}
                className="mt-space-sm inline-flex min-h-12 items-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent"
              >
                {t("common.retry")}
              </button>
            </div>
          ) : localGames.length === 0 ? (
            <p className="border border-line bg-raised px-space-md py-space-md font-body text-body-md text-ink-muted">
              {t("scorer.home.local.empty")}
            </p>
          ) : (
            <ul className="space-y-space-sm">
              {localGames.map(({ game, status }) => (
                <li key={game.id}>
                  <GameCard
                    awayTeam={game.awayTeam}
                    homeTeam={game.homeTeam}
                    status={localGameStatusLabel(status, t)}
                    meta={formatSchedule(game.scheduledStart, localeTag)}
                    href={`/score/${game.id}`}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="transfer-heading">
          <div className="mb-space-sm flex items-end justify-between gap-space-md">
            <h2
              id="transfer-heading"
              className="font-display text-headline-sm text-ink"
            >
              {t("scorer.home.transfer.title")}
            </h2>
            <span className="font-label-caps text-label-caps uppercase text-ink-muted">
              {t("scorer.home.transfer.badge")}
            </span>
          </div>

          <div className="border border-line bg-raised px-space-md py-space-md">
            <p className="font-body text-body-md text-ink-muted">
              {t("scorer.home.transfer.intro")}
            </p>

            <div className="mt-space-md flex flex-col gap-space-sm sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => void exportGames()}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent sm:w-auto"
              >
                {t("scorer.home.transfer.export")}
              </button>
              <label className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent sm:w-auto">
                {importing ? t("scorer.home.transfer.importing") : t("scorer.home.transfer.import")}
                <input
                  ref={importInput}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  disabled={importing}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void importGames(file);
                  }}
                />
              </label>
            </div>

            {transferNotice ? (
              <p
                role="status"
                className="mt-space-sm border-l-4 border-gold bg-surface-low px-space-sm py-space-sm font-body text-body-sm text-ink"
              >
                {transferNotice}
              </p>
            ) : null}
            {transferError ? (
              <p
                role="alert"
                className="mt-space-sm border-l-4 border-accent bg-accent-soft px-space-sm py-space-sm font-body text-body-sm text-ink"
              >
                {transferError}
              </p>
            ) : null}
          </div>
        </section>

        <DeleteOfflineData onDeleted={refreshLocal} />

        {user ? (
          <section aria-labelledby="scheduled-league-heading">
            <div className="mb-space-sm flex items-end justify-between gap-space-md">
              <h2
                id="scheduled-league-heading"
                className="font-display text-headline-sm text-ink"
              >
                {t("scorer.home.league.title")}
              </h2>
              <span className="font-label-caps text-label-caps uppercase text-ink-muted">
                {leagueSeason
                  ? `${leagueSeason.name}${
                      leagueTeams.length > 0
                        ? ` · ${t(
                            leagueTeams.length === 1
                              ? "scorer.home.league.teams.one"
                              : "scorer.home.league.teams.other",
                            { count: leagueTeams.length },
                          )}`
                        : ""
                    }`
                  : t("scorer.home.league.season")}
              </span>
            </div>

            {loadingLeague ? (
              <p className="border border-line bg-raised px-space-md py-space-md font-body text-body-md text-ink-muted">
                {t("scorer.home.league.loading")}
              </p>
            ) : leagueError ? (
              <div className="border border-line-strong bg-raised px-space-md py-space-md">
                <p className="font-body text-body-md text-ink">{leagueError}</p>
                <button
                  type="button"
                  onClick={refreshLeague}
                  className="mt-space-sm inline-flex min-h-12 items-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent"
                >
                  {t("common.retry")}
                </button>
              </div>
            ) : leagueNotice ? (
              <p className="border border-line bg-raised px-space-md py-space-md font-body text-body-md text-ink-muted">
                {leagueNotice}
              </p>
            ) : (
              <ul className="space-y-space-sm">
                {leagueGames.map((game) => (
                  <li key={game.id}>
                    <GameCard
                      awayTeam={game.awayTeam}
                      homeTeam={game.homeTeam}
                      status={remoteGameStatusLabel(
                        remoteGameStatus({ status: game.status }),
                        t,
                      )}
                      meta={leagueMeta(game, localeTag)}
                      href={`/score/${game.id}`}
                      action={
                        <button
                          type="button"
                          disabled={preparing === game.id}
                          onClick={() => void prepareLeague(game)}
                          className="inline-flex min-h-12 w-full items-center justify-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent disabled:opacity-60"
                        >
                          {preparing === game.id
                            ? t("scorer.home.preparing")
                            : t("scorer.home.prepare")}
                        </button>
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        {showLegacy ? (
          <section aria-labelledby="league-heading">
            <div className="mb-space-sm flex items-end justify-between gap-space-md">
              <h2
                id="league-heading"
                className="font-display text-headline-sm text-ink"
              >
                {t("scorer.home.server.title")}
              </h2>
              <span className="font-label-caps text-label-caps uppercase text-ink-muted">
                {t("scorer.home.server.badge")}
              </span>
            </div>

          {loadingRemote ? (
            <p className="border border-line bg-raised px-space-md py-space-md font-body text-body-md text-ink-muted">
              {t("scorer.home.server.loading")}
            </p>
          ) : remoteError ? (
            <div className="border border-line-strong bg-raised px-space-md py-space-md">
              <p className="font-body text-body-md text-ink">{remoteError}</p>
              <p className="mt-space-xs font-body text-body-sm text-ink-muted">
                {t("scorer.home.server.localStillAvailable")}
              </p>
              <button
                type="button"
                onClick={refreshRemote}
                className="mt-space-sm inline-flex min-h-12 items-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent"
              >
                {t("common.retry")}
              </button>
            </div>
          ) : remoteGames.length === 0 ? (
            <p className="border border-line bg-raised px-space-md py-space-md font-body text-body-md text-ink-muted">
              {t("scorer.home.server.empty")}
            </p>
          ) : (
            <ul className="space-y-space-sm">
              {remoteGames.map(({ game, status }) => (
                <li key={game.id}>
                  <GameCard
                    awayTeam={game.awayTeam}
                    homeTeam={game.homeTeam}
                    status={remoteGameStatusLabel(status, t)}
                    meta={formatSchedule(game.scheduledStart, localeTag)}
                    href={`/score/${game.id}`}
                    action={
                      <button
                        type="button"
                        disabled={preparing === game.id}
                        onClick={() => void prepare(game)}
                        className="inline-flex min-h-12 w-full items-center justify-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent disabled:opacity-60"
                      >
                        {preparing === game.id
                          ? t("scorer.home.preparing")
                          : t("scorer.home.prepare")}
                      </button>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
          </section>
        ) : null}

        {empty &&
        !loadingLocal &&
        !loadingRemote &&
        !loadingLeague &&
        !localError &&
        !remoteError ? (
          <p className="border border-line bg-surface-low px-space-md py-space-md font-body text-body-md text-ink-muted">
            {t("scorer.home.empty")}
          </p>
        ) : null}
      </div>
    </ScorerShell>
  );
}
