"use client";

import { Fragment, useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { rosterUpdatePayload } from "@/lib/admin";
import { visibleRosterName } from "@/lib/admin-privacy";
import { deleteRosterEntry, updateRosterEntry } from "@/lib/admin-api";
import type { LeagueRosterEntry, LeagueTeamSeason } from "@/lib/types";
import {
  CatalogCard,
  CompactField,
  Confirm,
  Editor,
  TableWrap,
  type Message,
} from "../shared/primitives";
import { deleteErrorText, errorText, formatDate } from "../shared/catalog-errors";
import {
  CATALOG_CELL as CELL,
  CATALOG_HEAD as HEAD,
  CATALOG_INPUT as INPUT,
  SMALL_BUTTON,
  SMALL_DANGER,
} from "../shared/styles";
import { RosterCsvImport } from "./roster-csv-import";

export function RosterCatalog({
  token,
  teamSeasons,
  rosters,
  identified,
  onChanged,
}: {
  token: string;
  teamSeasons: LeagueTeamSeason[];
  rosters: Record<string, LeagueRosterEntry[]>;
  identified: Record<string, boolean>;
  onChanged: () => Promise<void> | void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [jersey, setJersey] = useState("");
  const [primaryPosition, setPrimaryPosition] = useState("");
  const [eligibilityStart, setEligibilityStart] = useState("");
  const [eligibilityEnd, setEligibilityEnd] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const { t } = useI18n();

  function beginEdit(entry: LeagueRosterEntry) {
    setMessage(null);
    setConfirmingId(null);
    setEditingId(entry.id);
    setJersey(entry.jersey ?? "");
    setPrimaryPosition(entry.primaryPosition ?? "");
    setEligibilityStart(entry.eligibilityStart ?? "");
    setEligibilityEnd(entry.eligibilityEnd ?? "");
    setStatus(entry.status);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>, entry: LeagueRosterEntry) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      await updateRosterEntry(
        token,
        entry.id,
        rosterUpdatePayload({
          jersey,
          primaryPosition,
          eligibilityStart,
          eligibilityEnd,
          status,
        }),
      );
      setEditingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.roster.updated", {
          name: visibleRosterName(entry),
        }),
      });
      await onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(entry: LeagueRosterEntry) {
    setPending(true);
    setMessage(null);
    try {
      await deleteRosterEntry(token, entry.id);
      setConfirmingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.roster.deleted", {
          name: visibleRosterName(entry),
        }),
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
      testId="list-roster"
      title={t("admin.catalog.roster.title")}
      description={t("admin.catalog.roster.description")}
      message={message}
    >
      {teamSeasons.length === 0 ? (
        <p className="mt-4 font-body text-body-sm text-ink-muted">
          {t("admin.catalog.roster.empty")}
        </p>
      ) : (
        <div className="mt-4 space-y-6">
          {teamSeasons.map((teamSeason) => {
            const entries = rosters[teamSeason.id] ?? [];
            const namesHidden = identified[teamSeason.id] === false;
            return (
              <div
                key={teamSeason.id}
                className="border-t border-line pt-4 first:border-t-0 first:pt-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-title-lg uppercase text-ink">
                    {teamSeason.name}
                  </h3>
                  <span className="font-label-caps text-label-caps uppercase text-ink-muted">
                    {t(
                      entries.length === 1
                        ? "admin.catalog.roster.playerCount.one"
                        : "admin.catalog.roster.playerCount.other",
                      { count: entries.length },
                    )}
                  </span>
                </div>
                <RosterCsvImport
                  token={token}
                  teamSeason={teamSeason}
                  onImported={onChanged}
                />
                {namesHidden ? (
                  <p className="mt-2 border-l-4 border-line bg-surface-low px-3 py-2 font-body text-body-sm text-ink-muted">
                    {t("admin.catalog.roster.identifiedHidden")}
                  </p>
                ) : null}
                {entries.length === 0 ? (
                  <p className="mt-2 font-body text-body-sm text-ink-muted">
                    {t("admin.catalog.roster.emptyTeam")}
                  </p>
                ) : (
                  <TableWrap>
                    <thead>
                      <tr>
                        <th className={HEAD}>{t("admin.catalog.roster.player")}</th>
                        <th className={HEAD}>{t("admin.catalog.roster.jersey")}</th>
                        <th className={HEAD}>{t("admin.catalog.roster.position")}</th>
                        <th className={HEAD}>{t("admin.catalog.roster.eligibility")}</th>
                        <th className={HEAD}>{t("admin.catalog.roster.status")}</th>
                        <th className={HEAD}>{t("admin.common.actions")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((entry) => (
                        <Fragment key={entry.id}>
                          <tr>
                            <td className={CELL}>{visibleRosterName(entry)}</td>
                            <td className={CELL}>{entry.jersey ?? "—"}</td>
                            <td className={CELL}>{entry.primaryPosition ?? "—"}</td>
                            <td className={CELL}>
                              {formatDate(entry.eligibilityStart)} —{" "}
                              {formatDate(entry.eligibilityEnd)}
                            </td>
                            <td className={CELL}>
                              {entry.status === "active"
                                ? t("admin.roster.status.active")
                                : t("admin.roster.status.inactive")}
                            </td>
                            <td className={`${CELL} whitespace-nowrap`}>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  className={SMALL_BUTTON}
                                  onClick={() => beginEdit(entry)}
                                >
                                  {t("admin.common.edit")}
                                </button>
                                <button
                                  type="button"
                                  className={SMALL_DANGER}
                                  onClick={() => {
                                    setMessage(null);
                                    setEditingId(null);
                                    setConfirmingId(entry.id);
                                  }}
                                >
                                  {t("admin.catalog.roster.remove")}
                                </button>
                              </div>
                            </td>
                          </tr>
                          {editingId === entry.id ? (
                            <tr>
                              <td colSpan={6} className="border-b border-line px-2 pb-3">
                                <Editor
                                  pending={pending}
                                  onCancel={() => setEditingId(null)}
                                  onSubmit={(event) => handleSave(event, entry)}
                                >
                                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <CompactField
                                      label={t("admin.catalog.roster.jersey")}
                                      htmlFor={`roster-${entry.id}-jersey`}
                                    >
                                      <input
                                        id={`roster-${entry.id}-jersey`}
                                        maxLength={8}
                                        value={jersey}
                                        onChange={(event) => setJersey(event.target.value)}
                                        className={INPUT}
                                      />
                                    </CompactField>
                                    <CompactField
                                      label={t("admin.catalog.roster.position")}
                                      htmlFor={`roster-${entry.id}-position`}
                                    >
                                      <input
                                        id={`roster-${entry.id}-position`}
                                        maxLength={16}
                                        value={primaryPosition}
                                        onChange={(event) =>
                                          setPrimaryPosition(event.target.value)
                                        }
                                        className={INPUT}
                                      />
                                    </CompactField>
                                    <CompactField
                                      label={t("admin.catalog.roster.updatedLabel")}
                                      htmlFor={`roster-${entry.id}-status`}
                                    >
                                      <select
                                        id={`roster-${entry.id}-status`}
                                        value={status}
                                        onChange={(event) =>
                                          setStatus(
                                            event.target.value === "inactive"
                                              ? "inactive"
                                              : "active",
                                          )
                                        }
                                        className={INPUT}
                                      >
                                        <option value="active">
                                          {t("admin.roster.status.active")}
                                        </option>
                                        <option value="inactive">
                                          {t("admin.roster.status.inactive")}
                                        </option>
                                      </select>
                                    </CompactField>
                                    <CompactField
                                      label={t("admin.catalog.roster.eligibleFrom")}
                                      htmlFor={`roster-${entry.id}-start`}
                                    >
                                      <input
                                        id={`roster-${entry.id}-start`}
                                        type="date"
                                        value={eligibilityStart}
                                        onChange={(event) =>
                                          setEligibilityStart(event.target.value)
                                        }
                                        className={INPUT}
                                      />
                                    </CompactField>
                                    <CompactField
                                      label={t("admin.catalog.roster.eligibleUntil")}
                                      htmlFor={`roster-${entry.id}-end`}
                                    >
                                      <input
                                        id={`roster-${entry.id}-end`}
                                        type="date"
                                        value={eligibilityEnd}
                                        onChange={(event) =>
                                          setEligibilityEnd(event.target.value)
                                        }
                                        className={INPUT}
                                      />
                                    </CompactField>
                                  </div>
                                </Editor>
                              </td>
                            </tr>
                          ) : null}
                          {confirmingId === entry.id ? (
                            <tr>
                              <td colSpan={6} className="border-b border-line px-2 pb-3">
                                <Confirm
                                  text={t("admin.catalog.roster.confirm", {
                                    name: `${entry.firstName} ${entry.lastName}`,
                                    team: teamSeason.name,
                                  })}
                                  pending={pending}
                                  label={t("admin.catalog.roster.confirmLabel")}
                                  onConfirm={() => void handleDelete(entry)}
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
              </div>
            );
          })}
        </div>
      )}
    </CatalogCard>
  );
}
