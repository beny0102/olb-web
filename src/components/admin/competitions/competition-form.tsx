"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { createCompetition } from "@/lib/admin-api";
import { competitionPayload } from "@/lib/admin";
import type { LeagueCompetition, LeagueSeason } from "@/lib/types";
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

export function CompetitionForm({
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
      setMessage({ kind: "error", text: adminErrorText(error, t) });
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
