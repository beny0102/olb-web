"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { createGame } from "@/lib/admin-api";
import { gamePayload } from "@/lib/admin";
import type { LeagueCompetition, LeagueGame, LeagueSeason, LeagueTeamSeason } from "@/lib/types";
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

export function GameForm({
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
      setMessage({ kind: "error", text: adminErrorText(error, t) });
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
