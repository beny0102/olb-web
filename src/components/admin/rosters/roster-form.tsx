"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { createRosterEntry } from "@/lib/admin-api";
import { rosterEntryPayload, type AdminPlayer } from "@/lib/admin";
import type { LeagueRosterEntry, LeagueTeamSeason } from "@/lib/types";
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

export function RosterForm({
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
      setMessage({ kind: "error", text: adminErrorText(error, t) });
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
