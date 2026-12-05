"use client";

import { Fragment, useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { seasonUpdatePayload } from "@/lib/admin";
import { deleteSeason, updateSeason } from "@/lib/admin-api";
import type { LeagueSeason } from "@/lib/types";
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

export function SeasonCatalog({
  token,
  seasons,
  onChanged,
}: {
  token: string;
  seasons: LeagueSeason[];
  onChanged: () => Promise<void> | void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [name, setName] = useState("");
  const [year, setYear] = useState("");
  const [status, setStatus] = useState<"active" | "archived">("active");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const { t } = useI18n();

  function beginEdit(season: LeagueSeason) {
    setMessage(null);
    setConfirmingId(null);
    setEditingId(season.id);
    setName(season.name);
    setYear(String(season.year));
    setStatus(season.status);
    setStartsOn(season.startsOn ?? "");
    setEndsOn(season.endsOn ?? "");
  }

  async function handleSave(event: FormEvent<HTMLFormElement>, season: LeagueSeason) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const updated = await updateSeason(
        token,
        season.id,
        seasonUpdatePayload({ name, year, status, startsOn, endsOn }),
      );
      setEditingId(null);
      setMessage({ kind: "ok", text: t("admin.catalog.seasons.updated", { year: updated.year }) });
      await onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(season: LeagueSeason) {
    setPending(true);
    setMessage(null);
    try {
      await deleteSeason(token, season.id);
      setConfirmingId(null);
      setMessage({ kind: "ok", text: t("admin.catalog.seasons.deleted", { year: season.year }) });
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
      testId="list-seasons"
      title={t("admin.catalog.seasons.title")}
      description={t("admin.catalog.seasons.description")}
      message={message}
    >
      {seasons.length === 0 ? (
        <p className="mt-4 font-body text-body-sm text-ink-muted">
          {t("admin.catalog.seasons.empty")}
        </p>
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th className={HEAD}>{t("admin.common.name")}</th>
              <th className={HEAD}>{t("admin.common.year")}</th>
              <th className={HEAD}>{t("admin.catalog.seasons.status")}</th>
              <th className={HEAD}>{t("admin.catalog.seasons.dates")}</th>
              <th className={HEAD}>{t("admin.common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {seasons.map((season) => (
              <Fragment key={season.id}>
                <tr>
                  <td className={CELL}>{season.name}</td>
                  <td className={CELL}>{season.year}</td>
                  <td className={CELL}>
                    {season.status === "active"
                      ? t("admin.season.status.active")
                      : t("admin.season.status.archived")}
                  </td>
                  <td className={CELL}>
                    {formatDate(season.startsOn)} — {formatDate(season.endsOn)}
                  </td>
                  <td className={`${CELL} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={SMALL_BUTTON}
                        onClick={() => beginEdit(season)}
                      >
                        {t("admin.common.edit")}
                      </button>
                      <button
                        type="button"
                        className={SMALL_DANGER}
                        onClick={() => {
                          setMessage(null);
                          setEditingId(null);
                          setConfirmingId(season.id);
                        }}
                      >
                        {t("admin.common.delete")}
                      </button>
                    </div>
                  </td>
                </tr>
                {editingId === season.id ? (
                  <tr>
                    <td colSpan={5} className="border-b border-line px-2 pb-3">
                      <Editor
                        pending={pending}
                        onCancel={() => setEditingId(null)}
                        onSubmit={(event) => handleSave(event, season)}
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <CompactField
                            label={t("admin.common.name")}
                            htmlFor={`season-${season.id}-name`}
                          >
                            <input
                              id={`season-${season.id}-name`}
                              required
                              maxLength={120}
                              value={name}
                              onChange={(event) => setName(event.target.value)}
                              className={INPUT}
                            />
                          </CompactField>
                          <CompactField
                            label={t("admin.common.year")}
                            htmlFor={`season-${season.id}-year`}
                          >
                            <input
                              id={`season-${season.id}-year`}
                              type="number"
                              min={1900}
                              max={9999}
                              required
                              value={year}
                              onChange={(event) => setYear(event.target.value)}
                              className={INPUT}
                            />
                          </CompactField>
                          <CompactField
                            label={t("admin.common.status")}
                            htmlFor={`season-${season.id}-status`}
                          >
                            <select
                              id={`season-${season.id}-status`}
                              value={status}
                              onChange={(event) =>
                                setStatus(event.target.value === "archived" ? "archived" : "active")
                              }
                              className={INPUT}
                            >
                              <option value="active">{t("admin.season.status.active")}</option>
                              <option value="archived">{t("admin.season.status.archived")}</option>
                            </select>
                          </CompactField>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <CompactField
                              label={t("admin.catalog.seasons.start")}
                              htmlFor={`season-${season.id}-start`}
                            >
                              <input
                                id={`season-${season.id}-start`}
                                type="date"
                                value={startsOn}
                                onChange={(event) => setStartsOn(event.target.value)}
                                className={INPUT}
                              />
                            </CompactField>
                            <CompactField
                              label={t("admin.catalog.seasons.end")}
                              htmlFor={`season-${season.id}-end`}
                            >
                              <input
                                id={`season-${season.id}-end`}
                                type="date"
                                value={endsOn}
                                onChange={(event) => setEndsOn(event.target.value)}
                                className={INPUT}
                              />
                            </CompactField>
                          </div>
                        </div>
                        <p className="font-body text-body-sm text-ink-muted">
                          {t("admin.catalog.seasons.activeNote")}
                        </p>
                      </Editor>
                    </td>
                  </tr>
                ) : null}
                {confirmingId === season.id ? (
                  <tr>
                    <td colSpan={5} className="border-b border-line px-2 pb-3">
                      <Confirm
                        text={t("admin.catalog.seasons.confirm", { name: season.name })}
                        pending={pending}
                        label={t("admin.catalog.seasons.confirmLabel")}
                        onConfirm={() => void handleDelete(season)}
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
