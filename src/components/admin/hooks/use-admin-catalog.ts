"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
  AdminApiError,
  getTeamSeason,
  listCompetitions,
  listGames,
  listOrganizationPlayers,
  listOrganizationTeams,
  listSeasons,
  listTeamSeasons,
} from "@/lib/admin-api";
import { adminErrorMessage, shouldReloadSeason } from "@/lib/admin";
import type {
  AdminPlayer,
  AdminTeam,
} from "@/lib/admin";
import type {
  LeagueCompetition,
  LeagueGame,
  LeagueRosterEntry,
  LeagueSeason,
  LeagueTeamSeason,
} from "@/lib/types";

function catalogErrorText(error: unknown, t: (key: string) => string): string {
  if (!(error instanceof AdminApiError)) return t("admin.error.unexpected");
  return adminErrorMessage(error.status, t);
}

export function useAdminCatalog(
  token: string | null,
  organizationId: string | null,
) {
  const { t } = useI18n();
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
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !organizationId) return;
    let cancelled = false;
    async function loadOrganization() {
      setTeams([]);
      setPlayers([]);
      setRosters({});
      setSeasons([]);
      setCompetitions([]);
      setTeamSeasons([]);
      setGames([]);
      setSelectedSeasonId(null);
      setSelectedCompetitionId(null);
      try {
        const rows = await listSeasons(organizationId!);
        if (cancelled) return;
        setSeasons(rows);
        setSelectedSeasonId(
          rows.find((season) => season.status === "active")?.id ?? rows[0]?.id ?? null,
        );
      } catch (error) {
        if (!cancelled) setLoadError(catalogErrorText(error, t));
      }
    }
    void loadOrganization();
    return () => {
      cancelled = true;
    };
  }, [token, organizationId, t]);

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
        if (!cancelled) setLoadError(catalogErrorText(error, t));
      });
    return () => {
      cancelled = true;
    };
  }, [token, organizationId, catalogReload, t]);

  useEffect(() => {
    let cancelled = false;
    async function loadCompetitions() {
      if (!token || !selectedSeasonId) {
        setCompetitions([]);
        setSelectedCompetitionId(null);
        return;
      }
      setLoadError(null);
      try {
        const rows = await listCompetitions(selectedSeasonId);
        if (cancelled) return;
        setCompetitions(rows);
        setSelectedCompetitionId((current) =>
          current && rows.some((row) => row.id === current) ? current : (rows[0]?.id ?? null),
        );
      } catch (error) {
        if (cancelled) return;
        setCompetitions([]);
        setSelectedCompetitionId(null);
        setLoadError(catalogErrorText(error, t));
      }
    }
    void loadCompetitions();
    return () => {
      cancelled = true;
    };
  }, [token, selectedSeasonId, t]);

  useEffect(() => {
    let cancelled = false;
    async function loadTeamSeasons() {
      if (!token || !selectedCompetitionId) {
        setTeamSeasons([]);
        return;
      }
      try {
        const rows = await listTeamSeasons(selectedCompetitionId);
        if (!cancelled) setTeamSeasons(rows);
      } catch (error) {
        if (cancelled) return;
        setTeamSeasons([]);
        setLoadError(catalogErrorText(error, t));
      }
    }
    void loadTeamSeasons();
    return () => {
      cancelled = true;
    };
  }, [token, selectedCompetitionId, t]);

  useEffect(() => {
    let cancelled = false;
    async function loadRosters() {
      if (!token || teamSeasons.length === 0) {
        setRosters({});
        setRosterIdentified({});
        return;
      }
      try {
        const views = await Promise.all(
          teamSeasons.map((teamSeason) => getTeamSeason(token, teamSeason.id)),
        );
        if (cancelled) return;
        const next: Record<string, LeagueRosterEntry[]> = {};
        const identified: Record<string, boolean> = {};
        for (const view of views) {
          next[view.teamSeason.id] = view.roster;
          identified[view.teamSeason.id] = view.identified;
        }
        setRosters(next);
        setRosterIdentified(identified);
      } catch (error) {
        if (cancelled) return;
        setRosters({});
        setRosterIdentified({});
        setLoadError(catalogErrorText(error, t));
      }
    }
    void loadRosters();
    return () => {
      cancelled = true;
    };
  }, [token, teamSeasons, rosterReload, t]);

  useEffect(() => {
    let cancelled = false;
    async function loadGames() {
      if (!token || !selectedSeasonId) {
        setGames([]);
        return;
      }
      try {
        const rows = await listGames(selectedSeasonId);
        if (!cancelled) setGames(rows);
      } catch (error) {
        if (cancelled) return;
        setGames([]);
        setLoadError(catalogErrorText(error, t));
      }
    }
    void loadGames();
    return () => {
      cancelled = true;
    };
  }, [token, selectedSeasonId, gamesReload, t]);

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
      setLoadError(catalogErrorText(error, t));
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
      setLoadError(catalogErrorText(error, t));
    }
  }

  async function refreshTeamSeasons(competitionId: string) {
    try {
      setTeamSeasons(await listTeamSeasons(competitionId));
      setRosterReload((value) => value + 1);
    } catch (error) {
      setLoadError(catalogErrorText(error, t));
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
      setLoadError(catalogErrorText(error, t));
    }
  }

  function handleSeasonCreated(season: LeagueSeason) {
    setSelectedSeasonId(season.id);
    void refreshSeasons(season.id);
  }

  function handleCompetitionCreated(competition: LeagueCompetition) {
    setSelectedCompetitionId(competition.id);
    void refreshCompetitions(competition.seasonId, competition.id);
  }

  function handleTeamCreated(team: AdminTeam) {
    setTeams((current) => [...current.filter((row) => row.id !== team.id), team]);
  }

  function handlePlayerCreated(player: AdminPlayer) {
    setPlayers((current) => [...current.filter((row) => row.id !== player.id), player]);
  }

  function handleTeamSeasonCreated(teamSeason: LeagueTeamSeason) {
    if (teamSeason.competitionId) {
      void refreshTeamSeasons(teamSeason.competitionId);
    }
  }

  function handleSeasonsChanged() {
    void refreshSeasons(selectedSeasonId ?? undefined);
  }

  function handleCompetitionsChanged() {
    if (selectedSeasonId) {
      void refreshCompetitions(selectedSeasonId, selectedCompetitionId ?? undefined);
    }
  }

  function handleTeamSeasonsChanged() {
    if (selectedCompetitionId) {
      void refreshTeamSeasons(selectedCompetitionId);
    }
  }

  function handleRosterChanged() {
    if (selectedCompetitionId) {
      void refreshTeamSeasons(selectedCompetitionId);
    } else {
      setRosterReload((value) => value + 1);
    }
  }

  function handleGameChanged() {
    setGamesReload((value) => value + 1);
  }

  function handleRosterCreated() {
    setRosterReload((value) => value + 1);
  }

  function handleGameCreated() {
    setGamesReload((value) => value + 1);
  }

  function reset() {
    setSeasons([]);
    setCompetitions([]);
    setTeamSeasons([]);
    setGames([]);
    setTeams([]);
    setPlayers([]);
    setRosters({});
    setRosterIdentified({});
    setSelectedSeasonId(null);
    setSelectedCompetitionId(null);
    setLoadError(null);
  }

  return {
    seasons,
    competitions,
    teamSeasons,
    games,
    teams,
    players,
    rosters,
    rosterIdentified,
    selectedSeasonId,
    selectedCompetitionId,
    setSelectedCompetitionId,
    loadError,
    handleSeasonChange,
    refreshCatalog,
    refreshAfterImport,
    handleSeasonCreated,
    handleCompetitionCreated,
    handleTeamCreated,
    handlePlayerCreated,
    handleTeamSeasonCreated,
    handleSeasonsChanged,
    handleCompetitionsChanged,
    handleTeamSeasonsChanged,
    handleRosterChanged,
    handleRosterCreated,
    handleGameCreated,
    handleGameChanged,
    reset,
  };
}
