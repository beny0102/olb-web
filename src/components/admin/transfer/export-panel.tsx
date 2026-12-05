"use client";

import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { AdminApiError, exportLeague } from "@/lib/admin-api";
import {
  bundleSummaryRows,
  exportLeagueErrorMessage,
  formatFileSize,
  leagueBundleMetadata,
} from "@/lib/admin-transfer";
import type { LeagueSeason } from "@/lib/types";
import {
  TRANSFER_BUTTON as BUTTON,
  TRANSFER_INPUT as INPUT,
  TRANSFER_LABEL as LABEL,
  TransferMessageLine,
  type TransferMessage,
} from "./shared";

export function TransferExportPanel({
  token,
  seasons,
  selectedSeasonId,
  canExportIdentified,
}: {
  token: string;
  seasons: LeagueSeason[];
  selectedSeasonId: string | null;
  canExportIdentified: boolean;
}) {
  const { locale, t } = useI18n();
  const defaultSeasonId = selectedSeasonId ?? "";
  const [season, setSeason] = useState({
    tracked: defaultSeasonId,
    value: defaultSeasonId,
  });
  if (season.tracked !== defaultSeasonId) {
    setSeason({ tracked: defaultSeasonId, value: defaultSeasonId });
  }
  const exportSeasonId = season.value;
  const [exportIdentified, setExportIdentified] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<TransferMessage>(null);
  const [exportInfo, setExportInfo] = useState<{
    fileName: string;
    bytes: number;
    summary: ReturnType<typeof leagueBundleMetadata>["summary"];
  } | null>(null);

  async function handleExport() {
    setExporting(true);
    setExportMessage(null);
    try {
      const result = await exportLeague(
        token,
        exportSeasonId || null,
        canExportIdentified && exportIdentified,
      );
      const blob = new Blob([result.content], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = result.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setExportInfo({
        fileName: result.fileName,
        bytes: result.bytes,
        summary: leagueBundleMetadata(result.bundle).summary,
      });
      setExportMessage({
        kind: "ok",
        text: t("admin.transfer.export.success", { fileName: result.fileName }),
      });
    } catch (error) {
      setExportMessage({
        kind: "error",
        text:
          error instanceof AdminApiError
            ? exportLeagueErrorMessage(error.status, t)
            : t("admin.transfer.export.failed"),
      });
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="border border-line p-4">
      <h3 className="font-display text-headline-sm uppercase text-ink">
        {t("admin.transfer.export.title")}
      </h3>
      <div className="mt-3">
        <label className={LABEL} htmlFor="export-season">
          {t("admin.transfer.export.season")}
        </label>
        <select
          id="export-season"
          value={exportSeasonId}
          onChange={(event) =>
            setSeason({ tracked: defaultSeasonId, value: event.target.value })
          }
          className={`${INPUT} mt-1`}
        >
          <option value="">{t("admin.transfer.export.allSeasons")}</option>
          {seasons.map((season) => (
            <option key={season.id} value={season.id}>
              {season.year} · {season.name}
            </option>
          ))}
        </select>
      </div>
      {canExportIdentified ? (
        <div className="mt-3 border border-line bg-surface-low p-3">
          <label className="flex items-start gap-2 font-body text-body-sm text-ink">
            <input
              type="checkbox"
              checked={exportIdentified}
              onChange={(event) => setExportIdentified(event.target.checked)}
              className="mt-1"
            />
            <span>{t("admin.transfer.export.identified")}</span>
          </label>
          <p className="mt-2 font-body text-body-sm text-ink-muted">
            {t("admin.transfer.export.identifiedHint")}
          </p>
          {exportIdentified ? (
            <p
              role="alert"
              className="mt-2 border-l-4 border-accent bg-accent-soft px-3 py-2 font-body text-body-sm text-ink"
            >
              {t("admin.transfer.export.identifiedWarning")}
            </p>
          ) : null}
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => void handleExport()}
        disabled={exporting}
        className={`${BUTTON} mt-3`}
      >
        {exporting
          ? t("admin.transfer.export.pending")
          : t("admin.transfer.export.submit")}
      </button>
      <TransferMessageLine message={exportMessage} />
      {exportInfo ? (
        <div className="mt-4 border-t border-line pt-3">
          <p className="font-body text-body-sm text-ink">
            <span className="font-semibold">{exportInfo.fileName}</span>{" "}
            <span className="text-ink-muted">
              ({formatFileSize(exportInfo.bytes, locale)})
            </span>
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {bundleSummaryRows(exportInfo.summary, t).map((row) => (
              <div key={row.key}>
                <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
                  {row.label}
                </dt>
                <dd className="font-tabular-stats text-tabular-stats text-ink">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  );
}
