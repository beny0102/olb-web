"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { createTeamSeason } from "@/lib/admin-api";
import { teamSeasonPayload } from "@/lib/admin";
import type { LeagueCompetition, LeagueSeason, LeagueTeamSeason } from "@/lib/types";
import {
  Empty,
  Field,
  FormCard,
  FormMessage,
  Submit,
  type Message,
} from "../shared/primitives";
import { FORM_INPUT as INPUT } from "../shared/styles";
import { adminErrorText } from "../shared/admin-error";

export function TeamSeasonForm({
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
      setMessage({ kind: "error", text: adminErrorText(error, t) });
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
