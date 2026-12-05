"use client";

import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import { orgAdminMemberships } from "@/lib/admin";
import { CompetitionCatalog } from "@/components/admin/competitions/competition-catalog";
import { CompetitionForm } from "@/components/admin/competitions/competition-form";
import { GameForm } from "@/components/admin/games/game-form";
import { GameList } from "@/components/admin/games/game-list";
import { useAdminCatalog } from "@/components/admin/hooks/use-admin-catalog";
import { useAdminSession } from "@/components/admin/hooks/use-admin-session";
import { OnboardingChecklist } from "@/components/admin/onboarding-checklist";
import { PlayerCatalog } from "@/components/admin/players/player-catalog";
import { PlayerForm } from "@/components/admin/players/player-form";
import { RedactionPanel } from "@/components/admin/redaction-panel";
import { RosterCatalog } from "@/components/admin/rosters/roster-catalog";
import { RosterForm } from "@/components/admin/rosters/roster-form";
import { SeasonCatalog } from "@/components/admin/seasons/season-catalog";
import { SeasonForm } from "@/components/admin/seasons/season-form";
import { LoginView } from "@/components/admin/session/login-view";
import { NoAccessView } from "@/components/admin/session/no-access-view";
import { TeamCatalog } from "@/components/admin/teams/team-catalog";
import { TeamForm } from "@/components/admin/teams/team-form";
import { TeamSeasonCatalog } from "@/components/admin/team-seasons/team-season-catalog";
import { TeamSeasonForm } from "@/components/admin/team-seasons/team-season-form";
import { TransferPanel } from "@/components/admin/transfer-panel";

export function AdminConsole() {
  const { t } = useI18n();
  const session = useAdminSession();
  const catalog = useAdminCatalog(session.token, session.organizationId);
  const {
    phase,
    token,
    user,
    memberships,
    organizations,
    organizationId,
    setOrganizationId,
    bootError,
    organizationUserCount,
    handleLogin,
  } = session;

  async function handleLogout() {
    await session.handleLogout();
    catalog.reset();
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
  for (const teamSeason of catalog.teamSeasons) {
    knownTeamMap.set(teamSeason.teamId, teamSeason.teamName);
  }
  for (const team of catalog.teams) knownTeamMap.set(team.id, team.name);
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
              <div className="mt-1 font-tabular-stats text-tabular-stats">
                {catalog.seasons.length}
              </div>
            </div>
            <div>
              <div className="font-label-caps text-label-caps uppercase text-band-muted">
                {t("admin.console.competitions")}
              </div>
              <div className="mt-1 font-tabular-stats text-tabular-stats">
                {catalog.competitions.length}
              </div>
            </div>
            <div>
              <div className="font-label-caps text-label-caps uppercase text-band-muted">
                {t("admin.console.enrollments")}
              </div>
              <div className="mt-1 font-tabular-stats text-tabular-stats">
                {catalog.teamSeasons.length}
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
        {catalog.loadError ? (
          <div className="mb-6 border-l-4 border-accent bg-accent-soft px-4 py-3 font-body text-body-sm text-ink">
            {catalog.loadError}
          </div>
        ) : null}

        {token && organizationId ? (
          <>
            <OnboardingChecklist
              data={{
                seasons: catalog.seasons.length,
                competitions: catalog.competitions.length,
                teamSeasons: catalog.teamSeasons.map((teamSeason) => ({
                  id: teamSeason.id,
                  rosterCount: catalog.rosters[teamSeason.id]?.length ?? 0,
                })),
                games: catalog.games.length,
                additionalUsers: Math.max(0, organizationUserCount - 1),
              }}
            />
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
              <div className="space-y-6">
                <SeasonForm
                  token={token}
                  organizationId={organizationId}
                  onCreated={catalog.handleSeasonCreated}
                />
                <SeasonCatalog
                  token={token}
                  seasons={catalog.seasons}
                  onChanged={catalog.handleSeasonsChanged}
                />
              </div>
              <div className="space-y-6">
                <CompetitionForm
                  token={token}
                  seasons={catalog.seasons}
                  selectedSeasonId={catalog.selectedSeasonId}
                  onSeasonChange={catalog.handleSeasonChange}
                  onCreated={catalog.handleCompetitionCreated}
                />
                <CompetitionCatalog
                  token={token}
                  competitions={catalog.competitions}
                  onChanged={catalog.handleCompetitionsChanged}
                />
              </div>
              <div className="space-y-6">
                <TeamForm
                  token={token}
                  organizationId={organizationId}
                  onCreated={catalog.handleTeamCreated}
                />
                <TeamCatalog
                  token={token}
                  teams={catalog.teams}
                  onChanged={catalog.refreshCatalog}
                />
              </div>
              <div className="space-y-6">
                <TeamSeasonForm
                  token={token}
                  seasons={catalog.seasons}
                  competitions={catalog.competitions}
                  teamOptions={teamOptions}
                  selectedSeasonId={catalog.selectedSeasonId}
                  selectedCompetitionId={catalog.selectedCompetitionId}
                  onSeasonChange={catalog.handleSeasonChange}
                  onCompetitionChange={catalog.setSelectedCompetitionId}
                  onCreated={catalog.handleTeamSeasonCreated}
                />
                <TeamSeasonCatalog
                  token={token}
                  teamSeasons={catalog.teamSeasons}
                  competitions={catalog.competitions}
                  onChanged={catalog.handleTeamSeasonsChanged}
                />
              </div>
              <div className="space-y-6">
                <PlayerForm
                  token={token}
                  organizationId={organizationId}
                  onCreated={catalog.handlePlayerCreated}
                />
                <PlayerCatalog
                  token={token}
                  players={catalog.players}
                  onChanged={catalog.refreshCatalog}
                />
              </div>
              <div className="space-y-6">
                <RosterForm
                  token={token}
                  teamSeasons={catalog.teamSeasons}
                  players={catalog.players}
                  onCreated={catalog.handleRosterCreated}
                />
              </div>
              <div className="space-y-6">
                <GameForm
                  token={token}
                  seasons={catalog.seasons}
                  competitions={catalog.competitions}
                  teamSeasons={catalog.teamSeasons}
                  selectedSeasonId={catalog.selectedSeasonId}
                  selectedCompetitionId={catalog.selectedCompetitionId}
                  onSeasonChange={catalog.handleSeasonChange}
                  onCompetitionChange={catalog.setSelectedCompetitionId}
                  onCreated={catalog.handleGameCreated}
                />
              </div>
              <div className="xl:col-span-2">
                <RosterCatalog
                  token={token}
                  teamSeasons={catalog.teamSeasons}
                  rosters={catalog.rosters}
                  identified={catalog.rosterIdentified}
                  onChanged={catalog.handleRosterChanged}
                />
              </div>
              <div className="xl:col-span-2">
                <TransferPanel
                  token={token}
                  organizationSlug={organization?.slug ?? ""}
                  seasons={catalog.seasons}
                  selectedSeasonId={catalog.selectedSeasonId}
                  canExportIdentified={orgMemberships.some(
                    (membership) => membership.scopeId === organizationId,
                  )}
                  onImported={catalog.refreshAfterImport}
                />
              </div>

              <div className="xl:col-span-2">
                <RedactionPanel token={token} />
              </div>

              <GameList
                token={token}
                games={catalog.games}
                onChanged={catalog.handleGameChanged}
              />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
