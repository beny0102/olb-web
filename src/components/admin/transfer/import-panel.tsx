"use client";

import { useState, type ChangeEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { AdminApiError, importLeague } from "@/lib/admin-api";
import {
  bundleSummaryRows,
  importConflicts,
  importLeagueErrorMessage,
  importPayloadCode,
  leagueBundleMetadata,
  parseLeagueBundleText,
  type LeagueBundle,
  type LeagueImportConflict,
  type LeagueImportResult,
} from "@/lib/admin-transfer";
import {
  ConflictList,
  DiffTable,
  TRANSFER_BUTTON as BUTTON,
  TRANSFER_LABEL as LABEL,
  TRANSFER_SECONDARY as SECONDARY,
  TransferMessageLine,
  transferErrorStatus,
  transferFormatTimestamp,
  type TransferMessage,
} from "./shared";

export function TransferImportPanel({
  token,
  organizationSlug,
  onImported,
}: {
  token: string;
  organizationSlug: string;
  onImported: () => Promise<void> | void;
}) {
  const { locale, t } = useI18n();
  const [fileName, setFileName] = useState<string | null>(null);
  const [bundle, setBundle] = useState<LeagueBundle | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [preview, setPreview] = useState<LeagueImportResult | null>(null);
  const [applied, setApplied] = useState<LeagueImportResult | null>(null);
  const [serverConflicts, setServerConflicts] = useState<LeagueImportConflict[]>([]);
  const [importMessage, setImportMessage] = useState<TransferMessage>(null);
  const [pending, setPending] = useState<"preview" | "apply" | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setBundle(null);
    setParseError(null);
    setPreview(null);
    setApplied(null);
    setServerConflicts([]);
    setImportMessage(null);

    try {
      const text = await file.text();
      const parsed = parseLeagueBundleText(text, t);
      setBundle(parsed.bundle);
      setParseError(parsed.error);
    } catch {
      setBundle(null);
      setParseError(t("admin.transfer.import.unreadable"));
    }
  }

  function handleImportError(error: unknown) {
    const status = transferErrorStatus(error);
    const detail = error instanceof AdminApiError ? error.detail : null;
    const code = error instanceof AdminApiError ? importPayloadCode(error.payload) : null;
    const metadata = bundle ? leagueBundleMetadata(bundle) : null;
    setServerConflicts(
      error instanceof AdminApiError ? importConflicts(error.payload) : [],
    );
    setImportMessage({
      kind: "error",
      text:
        error instanceof AdminApiError
          ? importLeagueErrorMessage(
              { status, code, detail },
              {
                organizationSlug: organizationSlug || t("admin.transfer.import.orgFallback"),
                bundleSlug: metadata?.organizationSlug ?? null,
              },
              t,
            )
          : t("admin.transfer.import.failed"),
    });
  }

  async function handlePreview() {
    if (!bundle) return;
    setPending("preview");
    setImportMessage(null);
    setApplied(null);
    setServerConflicts([]);
    try {
      const result = await importLeague(token, bundle, true);
      setPreview(result);
      setImportMessage(
        result.conflicts.length > 0
          ? {
              kind: "error",
              text:
                result.conflicts.length === 1
                  ? t("admin.transfer.import.previewConflicts.one", {
                      count: result.conflicts.length,
                    })
                  : t("admin.transfer.import.previewConflicts.other", {
                      count: result.conflicts.length,
                    }),
            }
          : { kind: "ok", text: t("admin.transfer.import.previewReady") },
      );
    } catch (error) {
      setPreview(null);
      handleImportError(error);
    } finally {
      setPending(null);
    }
  }

  async function handleApply() {
    if (!bundle || !preview || preview.conflicts.length > 0 || serverConflicts.length > 0) {
      return;
    }
    setPending("apply");
    setImportMessage(null);
    try {
      const result = await importLeague(token, bundle, false);
      setApplied(result);
      setPreview(result);
      setServerConflicts([]);
      setImportMessage({ kind: "ok", text: t("admin.transfer.import.applied") });
      await onImported();
    } catch (error) {
      handleImportError(error);
    } finally {
      setPending(null);
    }
  }

  const metadata = bundle ? leagueBundleMetadata(bundle) : null;
  const conflicts = preview && preview.conflicts.length > 0
    ? preview.conflicts
    : serverConflicts;
  const mismatch =
    metadata !== null &&
    organizationSlug.length > 0 &&
    metadata.organizationSlug !== organizationSlug;
  const canApply =
    bundle !== null &&
    preview !== null &&
    preview.conflicts.length === 0 &&
    serverConflicts.length === 0 &&
    pending === null;

  return (
    <div className="border border-line p-4">
      <h3 className="font-display text-headline-sm uppercase text-ink">
        {t("admin.transfer.import.title")}
      </h3>
      <p className="mt-2 font-body text-body-sm text-ink-muted">
        {t("admin.transfer.import.organization")}{" "}
        <span className="font-semibold text-ink">{organizationSlug || "—"}</span>
      </p>
      <div className="mt-3">
        <label className={LABEL} htmlFor="import-file">
          {t("admin.transfer.import.file")}
        </label>
        <input
          id="import-file"
          type="file"
          accept="application/json,.json"
          onChange={(event) => void handleFileChange(event)}
          className="mt-1 block w-full max-w-full border border-line-strong bg-raised px-2 py-2 font-body text-body-sm text-ink file:mr-3 file:border-0 file:bg-band file:px-3 file:py-1 file:font-label-caps file:text-label-caps file:uppercase file:text-band-ink"
        />
        {fileName ? (
          <p className="mt-1 font-body text-body-sm text-ink-muted">{fileName}</p>
        ) : null}
      </div>

      {parseError ? (
        <div
          role="alert"
          className="mt-3 border-l-4 border-accent bg-accent-soft px-3 py-2 font-body text-body-sm text-ink"
        >
          {parseError}
        </div>
      ) : null}

      {metadata ? (
        <div className="mt-4 border-t border-line pt-3">
          <dl className="grid grid-cols-2 gap-2">
            <div>
              <dt className={LABEL}>{t("admin.transfer.import.format")}</dt>
              <dd className="font-body text-body-sm text-ink">{metadata.format}</dd>
            </div>
            <div>
              <dt className={LABEL}>{t("admin.transfer.import.organizationLabel")}</dt>
              <dd className="font-body text-body-sm text-ink">
                {metadata.organizationName || "—"} · {metadata.organizationSlug}
              </dd>
            </div>
            <div>
              <dt className={LABEL}>{t("admin.transfer.import.exported")}</dt>
              <dd className="font-body text-body-sm text-ink">
                {transferFormatTimestamp(metadata.exportedAt, locale)}
              </dd>
            </div>
          </dl>
          <p
            className={`mt-3 border-l-4 px-3 py-2 font-body text-body-sm text-ink ${
              metadata.identified
                ? "border-accent bg-accent-soft"
                : "border-line bg-surface-low"
            }`}
          >
            <span className="font-semibold">
              {t("admin.transfer.import.identified")}:{" "}
            </span>
            {metadata.identified
              ? t("admin.transfer.import.identifiedYes", {
                  count: metadata.consents,
                })
              : t("admin.transfer.import.identifiedNo")}
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {bundleSummaryRows(metadata.summary, t).map((row) => (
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
          {mismatch ? (
            <p
              role="alert"
              className="mt-3 border-l-4 border-accent bg-accent-soft px-3 py-2 font-body text-body-sm text-ink"
            >
              {t("admin.transfer.import.mismatch", {
                bundle: metadata.organizationSlug,
                organization: organizationSlug,
              })}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void handlePreview()}
          disabled={bundle === null || pending !== null}
          className={SECONDARY}
        >
          {pending === "preview"
            ? t("admin.transfer.import.previewing")
            : t("admin.transfer.import.preview")}
        </button>
        <button
          type="button"
          onClick={() => void handleApply()}
          disabled={!canApply}
          className={BUTTON}
        >
          {pending === "apply"
            ? t("admin.transfer.import.applying")
            : t("admin.transfer.import.apply")}
        </button>
      </div>
      <TransferMessageLine message={importMessage} />

      <ConflictList conflicts={conflicts} />

      {preview ? (
        <DiffTable
          result={preview}
          title={t("admin.transfer.diff.previewTitle")}
        />
      ) : null}
      {applied ? (
        <DiffTable result={applied} title={t("admin.transfer.diff.appliedTitle")} />
      ) : null}
    </div>
  );
}
