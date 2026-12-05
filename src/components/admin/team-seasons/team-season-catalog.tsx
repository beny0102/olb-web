"use client";

import { Fragment, useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { teamSeasonUpdatePayload } from "@/lib/admin";
import { deleteTeamSeason, updateTeamSeason } from "@/lib/admin-api";
import type { LeagueCompetition, LeagueTeamSeason } from "@/lib/types";
import {
  CatalogCard,
  CompactField,
  Confirm,
  Editor,
  TableWrap,
  type Message,
} from "../shared/primitives";
import { deleteErrorText, errorText } from "../shared/catalog-errors";
import {
  CATALOG_CELL as CELL,
  CATALOG_HEAD as HEAD,
  CATALOG_INPUT as INPUT,
  SMALL_BUTTON,
  SMALL_DANGER,
} from "../shared/styles";

export function TeamSeasonCatalog({
  token,
  teamSeasons,
  competitions,
  onChanged,
}: {
  token: string;
  teamSeasons: LeagueTeamSeason[];
  competitions: LeagueCompetition[];
  onChanged: () => Promise<void> | void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [name, setName] = useState("");
  const [abbreviation, setAbbreviation] = useState("");
  const [competitionId, setCompetitionId] = useState("");
  const { t } = useI18n();

  function beginEdit(teamSeason: LeagueTeamSeason) {
    setMessage(null);
    setConfirmingId(null);
    setEditingId(teamSeason.id);
    setName(teamSeason.name);
    setAbbreviation(teamSeason.abbreviation ?? "");
    setCompetitionId(teamSeason.competitionId ?? "");
  }

  async function handleSave(
    event: FormEvent<HTMLFormElement>,
    teamSeason: LeagueTeamSeason,
  ) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const updated = await updateTeamSeason(
        token,
        teamSeason.id,
        teamSeasonUpdatePayload({ name, abbreviation, competitionId }),
      );
      setEditingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.enrollments.updated", { name: updated.name }),
      });
      await onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(teamSeason: LeagueTeamSeason) {
    setPending(true);
    setMessage(null);
    try {
      await deleteTeamSeason(token, teamSeason.id);
      setConfirmingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.enrollments.deleted", { name: teamSeason.name }),
      });
      await onChanged();
    } catch (error) {
      setConfirmingId(null);
      setMessage({ kind: "error", text: deleteErrorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <CatalogCard
      testId="list-team-seasons"
      title={t("admin.catalog.enrollments.title")}
      description={t("admin.catalog.enrollments.description")}
      message={message}
    >
      {teamSeasons.length === 0 ? (
        <p className="mt-4 font-body text-body-sm text-ink-muted">
          {t("admin.catalog.enrollments.empty")}
        </p>
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th className={HEAD}>{t("admin.common.name")}</th>
              <th className={HEAD}>{t("admin.catalog.enrollments.team")}</th>
              <th className={HEAD}>{t("admin.catalog.enrollments.competition")}</th>
              <th className={HEAD}>{t("admin.catalog.enrollments.abbreviation")}</th>
              <th className={HEAD}>{t("admin.common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {teamSeasons.map((teamSeason) => (
              <Fragment key={teamSeason.id}>
                <tr>
                  <td className={CELL}>{teamSeason.name}</td>
                  <td className={CELL}>{teamSeason.teamName}</td>
                  <td className={CELL}>{teamSeason.competitionName ?? "—"}</td>
                  <td className={CELL}>{teamSeason.abbreviation ?? "—"}</td>
                  <td className={`${CELL} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={SMALL_BUTTON}
                        onClick={() => beginEdit(teamSeason)}
                      >
                        {t("admin.common.edit")}
                      </button>
                      <button
                        type="button"
                        className={SMALL_DANGER}
                        onClick={() => {
                          setMessage(null);
                          setEditingId(null);
                          setConfirmingId(teamSeason.id);
                        }}
                      >
                        {t("admin.common.delete")}
                      </button>
                    </div>
                  </td>
                </tr>
                {editingId === teamSeason.id ? (
                  <tr>
                    <td colSpan={5} className="border-b border-line px-2 pb-3">
                      <Editor
                        pending={pending}
                        onCancel={() => setEditingId(null)}
                        onSubmit={(event) => handleSave(event, teamSeason)}
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <CompactField
                            label={t("admin.common.name")}
                            htmlFor={`team-season-${teamSeason.id}-name`}
                          >
                            <input
                              id={`team-season-${teamSeason.id}-name`}
                              required
                              maxLength={120}
                              value={name}
                              onChange={(event) => setName(event.target.value)}
                              className={INPUT}
                            />
                          </CompactField>
                          <CompactField
                            label={t("admin.catalog.enrollments.abbreviation")}
                            htmlFor={`team-season-${teamSeason.id}-abbreviation`}
                          >
                            <input
                              id={`team-season-${teamSeason.id}-abbreviation`}
                              maxLength={16}
                              value={abbreviation}
                              onChange={(event) => setAbbreviation(event.target.value)}
                              className={INPUT}
                            />
                          </CompactField>
                          <CompactField
                            label={t("admin.catalog.enrollments.competition")}
                            htmlFor={`team-season-${teamSeason.id}-competition`}
                          >
                            <select
                              id={`team-season-${teamSeason.id}-competition`}
                              value={competitionId}
                              onChange={(event) => setCompetitionId(event.target.value)}
                              className={INPUT}
                            >
                              <option value="">{t("admin.common.select")}</option>
                              {competitions.map((competition) => (
                                <option key={competition.id} value={competition.id}>
                                  {competition.name}
                                </option>
                              ))}
                            </select>
                          </CompactField>
                        </div>
                        <p className="font-body text-body-sm text-ink-muted">
                          {t("admin.catalog.enrollments.moveNote")}
                        </p>
                      </Editor>
                    </td>
                  </tr>
                ) : null}
                {confirmingId === teamSeason.id ? (
                  <tr>
                    <td colSpan={5} className="border-b border-line px-2 pb-3">
                      <Confirm
                        text={t("admin.catalog.enrollments.confirm", { name: teamSeason.name })}
                        pending={pending}
                        label={t("admin.catalog.enrollments.confirmLabel")}
                        onConfirm={() => void handleDelete(teamSeason)}
                        onCancel={() => setConfirmingId(null)}
                      />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
          </tbody>
        </TableWrap>
      )}
    </CatalogCard>
  );
}
