"use client";

import { useId, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import type { Translate } from "@/lib/i18n";
import { AdminApiError, importRoster } from "@/lib/admin-api";
import {
  parseRosterCsv,
  rosterActionLabel,
  rosterCsvPayload,
  rosterImportErrorMessage,
  type RosterCsvParseResult,
  type RosterImportResult,
} from "@/lib/admin-transfer";
import type { LeagueTeamSeason } from "@/lib/types";
import { FormMessage, TableWrap, type Message } from "../shared/primitives";
import {
  CATALOG_CELL as CELL,
  CATALOG_HEAD as HEAD,
  SMALL_BUTTON,
} from "../shared/styles";

function rosterImportErrorText(error: unknown, t: Translate): string {
  if (error instanceof AdminApiError) {
    return rosterImportErrorMessage(error.status, error.detail, t);
  }
  return t("admin.error.unexpected");
}

export function RosterCsvImport({
  token,
  teamSeason,
  onImported,
}: {
  token: string;
  teamSeason: LeagueTeamSeason;
  onImported: () => Promise<void> | void;
}) {
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<RosterCsvParseResult | null>(null);
  const [preview, setPreview] = useState<RosterImportResult | null>(null);
  const [applied, setApplied] = useState<RosterImportResult | null>(null);
  const [pending, setPending] = useState<"preview" | "apply" | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const { t } = useI18n();

  function resetDerived() {
    setParsed(null);
    setPreview(null);
    setApplied(null);
    setMessage(null);
  }

  async function handlePreview() {
    const result = parseRosterCsv(text, t);
    setParsed(result);
    setPreview(null);
    setApplied(null);
    setMessage(null);

    if (result.rows.length === 0) {
      setMessage({
        kind: "error",
        text: t("admin.csv.empty"),
      });
      return;
    }
    if (result.errors.length > 0) {
      setMessage({
        kind: "error",
        text: t(
          result.errors.length === 1 ? "admin.csv.fixRows.one" : "admin.csv.fixRows.other",
          { count: result.errors.length },
        ),
      });
      return;
    }

    setPending("preview");
    try {
      const next = await importRoster(token, teamSeason.id, rosterCsvPayload(result.rows), true);
      setPreview(next);
      setMessage({
        kind: "ok",
        text: t("admin.csv.previewResult", {
          players: t(
            next.created.players === 1 ? "admin.csv.players.one" : "admin.csv.players.other",
            { count: next.created.players },
          ),
          entries: t(
            next.created.rosterEntries === 1
              ? "admin.csv.entries.one"
              : "admin.csv.entries.other",
            { count: next.created.rosterEntries },
          ),
          updates: t(
            next.updated.rosterEntries === 1
              ? "admin.csv.updates.one"
              : "admin.csv.updates.other",
            { count: next.updated.rosterEntries },
          ),
        }),
      });
    } catch (error) {
      setMessage({ kind: "error", text: rosterImportErrorText(error, t) });
    } finally {
      setPending(null);
    }
  }

  async function handleApply() {
    if (!parsed || parsed.rows.length === 0 || parsed.errors.length > 0) return;
    setPending("apply");
    setMessage(null);
    try {
      const result = await importRoster(
        token,
        teamSeason.id,
        rosterCsvPayload(parsed.rows),
        false,
      );
      setPreview(result);
      setApplied(result);
      setMessage({
        kind: "ok",
        text: t("admin.csv.imported", {
          players: t(
            result.created.players === 1 ? "admin.csv.players.one" : "admin.csv.players.other",
            { count: result.created.players },
          ),
          entries: t(
            result.created.rosterEntries === 1
              ? "admin.csv.entries.one"
              : "admin.csv.entries.other",
            { count: result.created.rosterEntries },
          ),
          updates: t(
            result.updated.rosterEntries === 1
              ? "admin.csv.updates.one"
              : "admin.csv.updates.other",
            { count: result.updated.rosterEntries },
          ),
        }),
      });
      await onImported();
    } catch (error) {
      setMessage({ kind: "error", text: rosterImportErrorText(error, t) });
    } finally {
      setPending(null);
    }
  }

  const canApply =
    parsed !== null &&
    parsed.rows.length > 0 &&
    parsed.errors.length === 0 &&
    applied === null &&
    pending === null;
  const inputId = useId();

  return (
    <details className="mt-3 border border-line">
      <summary className="cursor-pointer px-3 py-2 font-label-caps text-label-caps uppercase text-ink transition-colors hover:text-accent">
        {t("admin.csv.summary")}
      </summary>
      <div className="border-t border-line px-3 py-3">
        <p className="font-body text-body-sm text-ink-muted">
          {t("admin.csv.instructionsBefore")}{" "}
          <span className="font-semibold text-ink">
            {t("admin.csv.instructionsColumns")}
          </span>
          . {t("admin.csv.instructionsAfter")}
        </p>
        <label
          htmlFor={inputId}
          className="mt-2 block font-label-caps text-label-caps uppercase text-ink-muted"
        >
          {t("admin.csv.inputLabel")}
        </label>
        <textarea
          id={inputId}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            resetDerived();
          }}
          rows={5}
          placeholder={"Ana,García,12,SS\nLuis,Pérez,,CF"}
          className="mt-1 min-h-32 w-full border border-line-strong bg-raised px-2 py-2 font-body text-body-sm text-ink outline-none transition-colors focus:border-band"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handlePreview()}
            disabled={text.trim().length === 0 || pending !== null}
            className={SMALL_BUTTON}
          >
            {pending === "preview" ? t("admin.csv.previewing") : t("admin.csv.preview")}
          </button>
          <button
            type="button"
            onClick={() => void handleApply()}
            disabled={!canApply}
            className={SMALL_BUTTON}
          >
            {pending === "apply" ? t("admin.csv.applying") : t("admin.csv.apply")}
          </button>
        </div>
        {message ? (
          <div className="mt-3">
            <FormMessage message={message} />
          </div>
        ) : null}
        {parsed && parsed.errors.length > 0 ? (
          <ul className="mt-3 list-disc border-l-4 border-accent bg-accent-soft px-6 py-2 font-body text-body-sm text-ink">
            {parsed.errors.map((error) => (
              <li key={`${error.line}-${error.message}`}>
                {t("admin.csv.line", { line: error.line, message: error.message })}
              </li>
            ))}
          </ul>
        ) : null}
        {parsed && parsed.rows.length > 0 ? (
          <TableWrap>
            <thead>
              <tr>
                <th className={HEAD}>{t("admin.csv.table.row")}</th>
                <th className={HEAD}>{t("admin.csv.table.name")}</th>
                <th className={HEAD}>{t("admin.csv.table.jersey")}</th>
                <th className={HEAD}>{t("admin.csv.table.position")}</th>
                <th className={HEAD}>{t("admin.csv.table.action")}</th>
              </tr>
            </thead>
            <tbody>
              {parsed.rows.map((row, index) => {
                const resultRow = preview?.rows[index];
                return (
                  <tr key={`${row.firstName}-${row.lastName}-${index}`}>
                    <td className={CELL}>{index + 1}</td>
                    <td className={CELL}>
                      {row.firstName} {row.lastName}
                    </td>
                    <td className={CELL}>{row.jersey || "—"}</td>
                    <td className={CELL}>{row.primaryPosition || "—"}</td>
                    <td className={CELL}>
                      {resultRow
                        ? rosterActionLabel(resultRow.action, t)
                        : t("admin.csv.pending")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        ) : null}
      </div>
    </details>
  );
}
