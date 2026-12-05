"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
  ADMIN_TOKEN_KEY,
  type AdminIdentity,
  type AdminMembership,
  type AdminOrganization,
  type AdminUser,
} from "@/lib/admin";
import {
  AdminApiError,
  listCompetitions,
  listOrganizations,
  listSeasons,
  listTeamSeasons,
  me,
} from "@/lib/admin-api";
import {
  listMemberships,
  listUsers,
  mergeMemberships,
  mergeUsers,
  teamSeasonScopeLabel,
  type CreateUserResponse,
  type ScopeNames,
} from "@/lib/admin-users";
import type {
  LeagueCompetition,
  LeagueSeason,
  LeagueTeamSeason,
} from "@/lib/types";
import { userErrorText } from "@/components/admin/users/errors";
import type { ScopeOptions, ScopeOption } from "@/components/admin/users/scope-picker";

export type UsersPhase = "booting" | "login" | "forbidden" | "ready";

interface ScopeCatalog {
  organizations: AdminOrganization[];
  seasons: LeagueSeason[];
  competitions: LeagueCompetition[];
  teamSeasons: LeagueTeamSeason[];
}

const EMPTY_CATALOG: ScopeCatalog = {
  organizations: [],
  seasons: [],
  competitions: [],
  teamSeasons: [],
};

export function useUsersConsole() {
  const [phase, setPhase] = useState<UsersPhase>("booting");
  const [token, setToken] = useState<string | null>(null);
  const [identity, setIdentity] = useState<AdminIdentity | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [memberships, setMemberships] = useState<AdminMembership[]>([]);
  const [catalog, setCatalog] = useState<ScopeCatalog>(EMPTY_CATALOG);
  const [reloadNonce, setReloadNonce] = useState(0);
  const { t } = useI18n();

  const handleAuthError = useCallback((message: string) => {
    try {
      window.localStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {
      // Storage can be unavailable in private mode; the session is still dropped.
    }
    setBootError(message);
    setToken(null);
    setPhase("login");
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function restore() {
      let stored: string | null = null;
      try {
        stored = window.localStorage.getItem(ADMIN_TOKEN_KEY);
      } catch {
        stored = null;
      }
      if (!stored) {
        if (!cancelled) setPhase("login");
        return;
      }
      const activeToken = stored;
      try {
        const current = await me(activeToken);
        if (cancelled) return;
        const organization = current.memberships.find(
          (membership) =>
            membership.scopeType === "organization" && membership.role === "org_admin",
        );
        setToken(activeToken);
        setIdentity(current);
        if (!organization) {
          setPhase("forbidden");
          return;
        }
        setOrganizationId(organization.scopeId);
        setPhase("ready");
      } catch (error) {
        if (cancelled) return;
        if (error instanceof AdminApiError && error.status === 401) {
          try {
            window.localStorage.removeItem(ADMIN_TOKEN_KEY);
          } catch {
            // Ignore storage failures.
          }
        }
        setBootError(userErrorText(error, t));
        setPhase("login");
      }
    }
    void restore();
    return () => {
      cancelled = true;
    };
  }, [t]);

  useEffect(() => {
    if (phase !== "ready" || !token || !organizationId) return;
    let cancelled = false;

    async function loadUsers() {
      setLoadError(null);
      try {
        const [userRows, membershipRows] = await Promise.all([
          listUsers(token as string),
          listMemberships(token as string),
        ]);
        if (cancelled) return;
        setUsers((current) => mergeUsers(current, userRows));
        setMemberships(membershipRows);
      } catch (error) {
        if (cancelled) return;
        if (error instanceof AdminApiError && error.status === 401) {
          handleAuthError(error.message);
          return;
        }
        if (error instanceof AdminApiError && error.status === 403) {
          setBootError(error.message);
          setPhase("forbidden");
          return;
        }
        setLoadError(userErrorText(error, t));
      }
    }

    async function loadCatalog() {
      setCatalogError(null);
      try {
        const organization = organizationId as string;
        const [organizations, seasons] = await Promise.all([
          listOrganizations(),
          listSeasons(organization),
        ]);
        const competitionGroups = await Promise.allSettled(
          seasons.map((season) => listCompetitions(season.id)),
        );
        const competitions = competitionGroups.flatMap((group) =>
          group.status === "fulfilled" ? group.value : [],
        );
        const teamGroups = await Promise.allSettled(
          competitions.map((competition) => listTeamSeasons(competition.id)),
        );
        const teamSeasons = teamGroups.flatMap((group) =>
          group.status === "fulfilled" ? group.value : [],
        );
        if (cancelled) return;
        setCatalog({ organizations, seasons, competitions, teamSeasons });
      } catch (error) {
        if (cancelled) return;
        setCatalogError(userErrorText(error, t));
      }
    }

    void loadUsers();
    void loadCatalog();
    return () => {
      cancelled = true;
    };
  }, [phase, token, organizationId, reloadNonce, handleAuthError, t]);

  const names = useMemo<ScopeNames>(
    () => ({
      organizations: Object.fromEntries(
        catalog.organizations.map((organization) => [organization.id, organization.name]),
      ),
      competitions: Object.fromEntries(
        catalog.competitions.map((competition) => [competition.id, competition.name]),
      ),
      teamSeasons: Object.fromEntries(
        catalog.teamSeasons.map((teamSeason) => [
          teamSeason.id,
          teamSeasonScopeLabel(teamSeason),
        ]),
      ),
    }),
    [catalog],
  );

  const options = useMemo<ScopeOptions>(() => {
    const seasonNames = Object.fromEntries(
      catalog.seasons.map((season) => [season.id, `${season.name} (${season.year})`]),
    );
    const organizationOptions: ScopeOption[] = catalog.organizations
      .filter((organization) => organization.id === organizationId)
      .map((organization) => ({
        id: organization.id,
        label: organization.name,
      }));
    return {
      organization: organizationOptions,
      competition: catalog.competitions.map((competition) => ({
        id: competition.id,
        label: seasonNames[competition.seasonId]
          ? `${competition.name} · ${seasonNames[competition.seasonId]}`
          : competition.name,
      })),
      team_season: catalog.teamSeasons.map((teamSeason) => ({
        id: teamSeason.id,
        label: teamSeasonScopeLabel(teamSeason),
      })),
    };
  }, [catalog, organizationId]);

  function handleUserCreated(response: CreateUserResponse) {
    setUsers((current) => mergeUsers(current, [response.user]));
    setMemberships((current) => mergeMemberships(current, response.memberships));
  }

  function handleMembershipCreated(membership: AdminMembership) {
    setMemberships((current) => mergeMemberships(current, [membership]));
  }

  function handleUserUpdated(updated: AdminUser) {
    setUsers((current) =>
      current.map((user) => (user.id === updated.id ? updated : user)),
    );
  }

  function handleMembershipRemoved(membershipId: string) {
    setMemberships((current) =>
      current.filter((membership) => membership.id !== membershipId),
    );
  }

  function reload() {
    setReloadNonce((value) => value + 1);
  }

  return {
    phase,
    token,
    identity,
    organizationId,
    bootError,
    loadError,
    catalogError,
    users,
    memberships,
    names,
    options,
    organizationName:
      catalog.organizations.find(
        (organization) => organization.id === organizationId,
      )?.name ?? organizationId ?? "—",
    reload,
    handleUserCreated,
    handleMembershipCreated,
    handleUserUpdated,
    handleMembershipRemoved,
    handleAuthError,
  };
}
