"use client";

import { useI18n } from "@/components/i18n-provider";
import { AdminApiError } from "@/lib/admin-api";
import {
  importDiffRows,
  type LeagueImportConflict,
  type LeagueImportResult,
} from "@/lib/admin-transfer";
import { APP_TIME_ZONE, LOCALE_TAG, type Locale } from "@/lib/i18n/config";

export type TransferMessage = { kind: "ok" | "error"; text: string } | null;

export const TRANSFER_INPUT =
  "min-h-12 w-full border border-line-strong bg-raised px-3 font-body text-body-md text-ink outline-none transition-colors focus:border-band disabled:cursor-not-allowed disabled:bg-surface-low disabled:text-ink-muted";
export const TRANSFER_LABEL = "font-label-caps text-label-caps uppercase text-ink-muted";
export const TRANSFER_BUTTON =
  "min-h-12 border-b-2 border-transparent bg-band px-6 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band-ink transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-60";
export const TRANSFER_SECONDARY =
  "min-h-12 border border-line-strong bg-raised px-4 font-label-caps text-label-caps uppercase text-ink transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-60";
export const TRANSFER_CELL =
  "border-b border-line px-3 py-2 text-left font-body text-body-sm text-ink";
export const TRANSFER_HEAD =
  "border-b border-line-strong px-3 py-2 text-left font-label-caps text-label-caps uppercase text-ink-muted";
export const TRANSFER_TABLE_WRAP = "mt-4 overflow-x-auto";

export function transferFormatTimestamp(value: string, locale: Locale): string {
  if (value.length === 0) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: APP_TIME_ZONE,
  }).format(date);
}

export function transferErrorStatus(error: unknown): number {
  return error instanceof AdminApiError ? error.status : -1;
}

export function TransferMessageLine({ message }: { message: TransferMessage }) {
  if (!message) return null;
  return (
    <div
      role={message.kind === "error" ? "alert" : "status"}
      className={`mt-4 border-l-4 px-3 py-2 font-body text-body-sm ${
        message.kind === "ok"
          ? "border-gold bg-surface-low text-ink"
          : "border-accent bg-accent-soft text-ink"
      }`}
    >
      {message.text}
    </div>
  );
}

export function ConflictList({ conflicts }: { conflicts: LeagueImportConflict[] }) {
  const { t } = useI18n();
  if (conflicts.length === 0) return null;
  return (
    <div className="mt-4">
      <h4 className="font-label-caps text-label-caps uppercase text-accent">
        {t("admin.transfer.conflicts.title", { count: conflicts.length })}
      </h4>
      <ul className="mt-2 divide-y divide-line border border-line-strong">
        {conflicts.map((conflict, index) => (
          <li key={`${conflict.entity}-${conflict.id}-${index}`} className="px-3 py-2">
            <span className="font-label-caps text-label-caps uppercase text-ink-muted">
              {conflict.entity}
            </span>
            <p className="font-body text-body-sm text-ink">
              {conflict.message || conflict.key || conflict.id}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DiffTable({
  result,
  title,
}: {
  result: LeagueImportResult;
  title: string;
}) {
  const { t } = useI18n();
  return (
    <div className="mt-4">
      <h4 className="font-display text-headline-sm uppercase text-ink">{title}</h4>
      <div className={TRANSFER_TABLE_WRAP}>
        <table className="w-full min-w-[520px] border-collapse">
          <thead>
            <tr>
              <th className={TRANSFER_HEAD}>{t("admin.transfer.diff.entity")}</th>
              <th className={TRANSFER_HEAD}>{t("admin.transfer.diff.created")}</th>
              <th className={TRANSFER_HEAD}>{t("admin.transfer.diff.updated")}</th>
              <th className={TRANSFER_HEAD}>{t("admin.transfer.diff.unchanged")}</th>
            </tr>
          </thead>
          <tbody>
            {importDiffRows(result, t).map((row) => (
              <tr key={row.key}>
                <td className={TRANSFER_CELL}>{row.label}</td>
                <td className={TRANSFER_CELL}>{row.created}</td>
                <td className={TRANSFER_CELL}>{row.updated}</td>
                <td className={TRANSFER_CELL}>{row.unchanged}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {result.warnings.length > 0 ? (
        <ul className="mt-3 list-disc border-l-4 border-gold bg-surface-low px-6 py-3 font-body text-body-sm text-ink">
          {result.warnings.map((warning, index) => (
            <li key={`${warning}-${index}`}>{warning}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
