"use client";

import { Fragment, useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { competitionUpdatePayload } from "@/lib/admin";
import { deleteCompetition, updateCompetition } from "@/lib/admin-api";
import type { LeagueCompetition } from "@/lib/types";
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

export function CompetitionCatalog({
  token,
  competitions,
  onChanged,
}: {
  token: string;
  competitions: LeagueCompetition[];
  onChanged: () => Promise<void> | void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"league" | "division">("league");
  const [parentId, setParentId] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const { t } = useI18n();

  function beginEdit(competition: LeagueCompetition) {
    setMessage(null);
    setConfirmingId(null);
    setEditingId(competition.id);
    setName(competition.name);
    setKind(competition.kind);
    setParentId(competition.parentId ?? "");
    setSortOrder(String(competition.sortOrder));
  }

  async function handleSave(
    event: FormEvent<HTMLFormElement>,
    competition: LeagueCompetition,
  ) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const updated = await updateCompetition(
        token,
        competition.id,
        competitionUpdatePayload({ name, kind, parentId, sortOrder }),
      );
      setEditingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.competitions.updated", { name: updated.name }),
      });
      await onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(competition: LeagueCompetition) {
    setPending(true);
    setMessage(null);
    try {
      await deleteCompetition(token, competition.id);
      setConfirmingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.competitions.deleted", { name: competition.name }),
      });
      await onChanged();
    } catch (error) {
      setConfirmingId(null);
      setMessage({ kind: "error", text: deleteErrorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  const nameById = new Map(competitions.map((row) => [row.id, row.name]));

  return (
    <CatalogCard
      testId="list-competitions"
      title={t("admin.catalog.competitions.title")}
      description={t("admin.catalog.competitions.description")}
      message={message}
    >
      {competitions.length === 0 ? (
        <p className="mt-4 font-body text-body-sm text-ink-muted">
          {t("admin.catalog.competitions.empty")}
        </p>
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th className={HEAD}>{t("admin.common.name")}</th>
              <th className={HEAD}>{t("admin.catalog.competitions.kind")}</th>
              <th className={HEAD}>{t("admin.catalog.competitions.parent")}</th>
              <th className={HEAD}>{t("admin.catalog.competitions.levelOrder")}</th>
              <th className={HEAD}>{t("admin.common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {competitions.map((competition) => (
              <Fragment key={competition.id}>
                <tr>
                  <td className={CELL}>{competition.name}</td>
                  <td className={CELL}>
                    {competition.kind === "division"
                      ? t("admin.competition.kind.division")
                      : t("admin.competition.kind.league")}
                  </td>
                  <td className={CELL}>
                    {competition.parentId ? (nameById.get(competition.parentId) ?? "—") : "—"}
                  </td>
                  <td className={CELL}>
                    {competition.level} / {competition.sortOrder}
                  </td>
                  <td className={`${CELL} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={SMALL_BUTTON}
                        onClick={() => beginEdit(competition)}
                      >
                        {t("admin.common.edit")}
                      </button>
                      <button
                        type="button"
                        className={SMALL_DANGER}
                        onClick={() => {
                          setMessage(null);
                          setEditingId(null);
                          setConfirmingId(competition.id);
                        }}
                      >
                        {t("admin.common.delete")}
                      </button>
                    </div>
                  </td>
                </tr>
                {editingId === competition.id ? (
                  <tr>
                    <td colSpan={5} className="border-b border-line px-2 pb-3">
                      <Editor
                        pending={pending}
                        onCancel={() => setEditingId(null)}
                        onSubmit={(event) => handleSave(event, competition)}
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <CompactField
                            label={t("admin.common.name")}
                            htmlFor={`competition-${competition.id}-name`}
                          >
                            <input
                              id={`competition-${competition.id}-name`}
                              required
                              maxLength={120}
                              value={name}
                              onChange={(event) => setName(event.target.value)}
                              className={INPUT}
                            />
                          </CompactField>
                          <CompactField
                            label={t("admin.catalog.competitions.kind")}
                            htmlFor={`competition-${competition.id}-kind`}
                          >
                            <select
                              id={`competition-${competition.id}-kind`}
                              value={kind}
                              onChange={(event) =>
                                setKind(event.target.value === "division" ? "division" : "league")
                              }
                              className={INPUT}
                            >
                              <option value="league">{t("admin.competition.kind.league")}</option>
                              <option value="division">{t("admin.competition.kind.division")}</option>
                            </select>
                          </CompactField>
                          <CompactField
                            label={t("admin.catalog.competitions.parentField")}
                            htmlFor={`competition-${competition.id}-parent`}
                          >
                            <select
                              id={`competition-${competition.id}-parent`}
                              value={parentId}
                              onChange={(event) => setParentId(event.target.value)}
                              className={INPUT}
                            >
                              <option value="">{t("admin.common.noParent")}</option>
                              {competitions
                                .filter((row) => row.id !== competition.id)
                                .map((row) => (
                                  <option key={row.id} value={row.id}>
                                    {row.name}
                                  </option>
                                ))}
                            </select>
                          </CompactField>
                          <CompactField
                            label={t("admin.catalog.competitions.order")}
                            htmlFor={`competition-${competition.id}-sort`}
                          >
                            <input
                              id={`competition-${competition.id}-sort`}
                              type="number"
                              min={-10000}
                              max={10000}
                              required
                              value={sortOrder}
                              onChange={(event) => setSortOrder(event.target.value)}
                              className={INPUT}
                            />
                          </CompactField>
                        </div>
                        <p className="font-body text-body-sm text-ink-muted">
                          {t("admin.catalog.competitions.levelNote", { level: competition.level })}
                        </p>
                      </Editor>
                    </td>
                  </tr>
                ) : null}
                {confirmingId === competition.id ? (
                  <tr>
                    <td colSpan={5} className="border-b border-line px-2 pb-3">
                      <Confirm
                        text={t("admin.catalog.competitions.confirm", { name: competition.name })}
                        pending={pending}
                        label={t("admin.catalog.competitions.confirmLabel")}
                        onConfirm={() => void handleDelete(competition)}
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
