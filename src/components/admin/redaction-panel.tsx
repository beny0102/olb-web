"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
  redactionErrorMessage,
  redactionFieldLabel,
  withoutRedactedHit,
} from "@/lib/admin-privacy";
import {
  AdminApiError,
  createRedactions,
  listGameRedactions,
  searchFreeText,
  type EventRedaction,
  type FreeTextHit,
} from "@/lib/admin-api";
import { ConfirmDialog } from "./privacy/confirm-dialog";

const LABEL = "font-label-caps text-label-caps uppercase text-ink-muted";
const INPUT =
  "min-h-12 w-full rounded-none border border-line-strong bg-raised px-3 font-body text-body-md text-ink";
const BUTTON =
  "inline-flex min-h-12 items-center justify-center rounded-none border border-band bg-band px-5 font-label-caps text-label-caps uppercase text-band-ink hover:bg-ink disabled:opacity-60";
const SMALL_BUTTON =
  "inline-flex min-h-10 items-center justify-center rounded-none border border-line-strong px-3 font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent disabled:opacity-60";
const DANGER =
  "inline-flex min-h-12 items-center justify-center rounded-none border border-accent bg-accent px-5 font-label-caps text-label-caps uppercase text-band-ink hover:bg-ink disabled:opacity-60";
const CELL = "border-b border-line px-3 py-3 align-top font-body text-body-sm text-ink";

type Message = { kind: "ok" | "error"; text: string } | null;

function when(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(locale === "en" ? "en-US" : "es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function RedactionPanel({ token }: { token: string }) {
  const { locale, t } = useI18n();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<FreeTextHit[]>([]);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState<Message>(null);
  const [searchedQuery, setSearchedQuery] = useState("");
  const [selected, setSelected] = useState<FreeTextHit | null>(null);
  const [reason, setReason] = useState("");
  const [redacting, setRedacting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [redactMessage, setRedactMessage] = useState<Message>(null);
  const [redactionGameId, setRedactionGameId] = useState<string | null>(null);
  const [redactions, setRedactions] = useState<EventRedaction[]>([]);
  const [loadingRedactions, setLoadingRedactions] = useState(false);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    setSearched(true);
    setSearchedQuery(value);
    setSelected(null);
    setRedactMessage(null);
    if (value.length < 2) {
      setHits([]);
      setSearchMessage({ kind: "error", text: t("admin.privacy.search.required") });
      return;
    }
    setSearching(true);
    setSearchMessage(null);
    try {
      const result = await searchFreeText(token, value);
      setHits(result.items);
      if (result.items.length === 0) {
        setSearchMessage({ kind: "ok", text: t("admin.privacy.search.empty") });
      }
    } catch (error) {
      setHits([]);
      setSearchMessage({
        kind: "error",
        text:
          error instanceof AdminApiError
            ? redactionErrorMessage(error, t)
            : t("admin.privacy.error.generic"),
      });
    } finally {
      setSearching(false);
    }
  }

  function selectHit(hit: FreeTextHit) {
    setSelected(hit);
    setReason("");
    setRedactMessage(null);
    setConfirming(false);
  }

  async function loadRedactions(gameId: string) {
    setRedactionGameId(gameId);
    setLoadingRedactions(true);
    try {
      const result = await listGameRedactions(token, gameId);
      setRedactions(result.redactions);
    } catch (error) {
      setRedactions([]);
      setRedactMessage({
        kind: "error",
        text:
          error instanceof AdminApiError
            ? redactionErrorMessage(error, t)
            : t("admin.privacy.error.generic"),
      });
    } finally {
      setLoadingRedactions(false);
    }
  }

  async function handleRedact() {
    if (!selected) return;
    const hit = selected;
    setRedacting(true);
    setRedactMessage(null);
    try {
      await createRedactions(token, hit.gameId, hit.eventId, [hit.field], reason.trim());
      setConfirming(false);
      setRedactMessage({ kind: "ok", text: t("admin.privacy.success") });
      setSelected(null);
      setReason("");
      setHits((current) => withoutRedactedHit(current, hit));
      await loadRedactions(hit.gameId);
      if (searchedQuery.length >= 2) {
        try {
          const result = await searchFreeText(token, searchedQuery);
          setHits(withoutRedactedHit(result.items, hit));
        } catch {
          // The redaction already succeeded; keep the locally filtered results.
        }
      }
    } catch (error) {
      setConfirming(false);
      setRedactMessage({
        kind: "error",
        text:
          error instanceof AdminApiError
            ? redactionErrorMessage(error, t)
            : t("admin.privacy.error.generic"),
      });
    } finally {
      setRedacting(false);
    }
  }

  return (
    <section className="border border-line bg-raised">
      <div className="h-1 bg-band" />
      <div className="p-5 md:p-6">
        <span className="font-label-caps text-label-caps uppercase text-accent">
          {t("admin.privacy.eyebrow")}
        </span>
        <h2 className="mt-1 font-display text-headline-sm uppercase text-ink">
          {t("admin.privacy.title")}
        </h2>
        <p className="mt-2 max-w-3xl font-body text-body-sm text-ink-muted">
          {t("admin.privacy.description")}
        </p>

        <form onSubmit={(event) => void handleSearch(event)} className="mt-5 max-w-2xl">
          <label htmlFor="privacy-search" className={LABEL}>
            {t("admin.privacy.search.label")}
          </label>
          <div className="mt-1 flex flex-col gap-2 sm:flex-row">
            <input
              id="privacy-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("admin.privacy.search.placeholder")}
              className={INPUT}
            />
            <button type="submit" disabled={searching} className={BUTTON}>
              {searching
                ? t("admin.privacy.search.pending")
                : t("admin.privacy.search.action")}
            </button>
          </div>
          <p className="mt-2 font-body text-body-sm text-ink-muted">
            {t("admin.privacy.search.hint")}
          </p>
        </form>

        {searchMessage ? (
          <p
            role={searchMessage.kind === "error" ? "alert" : "status"}
            className={`mt-4 border-l-4 px-3 py-2 font-body text-body-sm text-ink ${
              searchMessage.kind === "error"
                ? "border-accent bg-accent-soft"
                : "border-line bg-surface-low"
            }`}
          >
            {searchMessage.text}
          </p>
        ) : null}

        {hits.length > 0 ? (
          <div className="mt-5">
            <p className="font-body text-body-sm text-ink-muted">
              {t("admin.privacy.search.results", { count: hits.length })}
            </p>
            <div className="mt-2 overflow-x-auto border border-line">
              <table className="w-full min-w-[48rem] border-collapse">
                <thead>
                  <tr className="bg-surface-low">
                    <th className={LABEL}>{t("admin.privacy.fieldLabel")}</th>
                    <th className={LABEL}>{t("admin.privacy.result.snippet")}</th>
                    <th className={LABEL}>{t("admin.common.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {hits.map((hit) => (
                    <tr
                      key={`${hit.gameId}-${hit.eventId}-${hit.field}`}
                      className={selected === hit ? "bg-accent-soft" : undefined}
                    >
                      <td className={CELL}>
                        <p className="font-semibold text-ink">
                          {redactionFieldLabel(hit.field, t)}
                        </p>
                        <p className="mt-1 font-body text-body-sm text-ink-muted">
                          {t("admin.privacy.result.meta", {
                            gameId: hit.gameId,
                            seq: hit.seq,
                            type: hit.type,
                          })}
                        </p>
                      </td>
                      <td className={CELL}>{hit.snippet}</td>
                      <td className={`${CELL} whitespace-nowrap`}>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            className={SMALL_BUTTON}
                            onClick={() => selectHit(hit)}
                          >
                            {t("admin.privacy.action.redact")}
                          </button>
                          <button
                            type="button"
                            className={SMALL_BUTTON}
                            disabled={loadingRedactions}
                            onClick={() => void loadRedactions(hit.gameId)}
                          >
                            {t("admin.privacy.result.redactions")}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : searched && !searching && searchMessage === null ? (
          <p className="mt-4 font-body text-body-sm text-ink-muted">
            {t("admin.privacy.search.empty")}
          </p>
        ) : null}

        {selected ? (
          <div className="mt-5 border border-line bg-surface-low p-4">
            <p className="font-display text-headline-sm text-ink">
              {redactionFieldLabel(selected.field, t)}
            </p>
            <p className="mt-1 font-body text-body-sm text-ink-muted">
              {t("admin.privacy.result.meta", {
                gameId: selected.gameId,
                seq: selected.seq,
                type: selected.type,
              })}
            </p>
            <label htmlFor="privacy-reason" className={`${LABEL} mt-4 block`}>
              {t("admin.privacy.reason.label")}
            </label>
            <textarea
              id="privacy-reason"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t("admin.privacy.reason.placeholder")}
              className={`${INPUT} mt-1`}
            />
            <button
              type="button"
              className={`${DANGER} mt-3`}
              disabled={redacting}
              onClick={() => {
                if (reason.trim().length === 0) {
                  setRedactMessage({
                    kind: "error",
                    text: t("admin.privacy.reason.required"),
                  });
                  return;
                }
                setRedactMessage(null);
                setConfirming(true);
              }}
            >
              {t("admin.privacy.action.redact")}
            </button>
          </div>
        ) : null}

        {redactMessage ? (
          <p
            role={redactMessage.kind === "error" ? "alert" : "status"}
            className={`mt-4 border-l-4 px-3 py-2 font-body text-body-sm text-ink ${
              redactMessage.kind === "error"
                ? "border-accent bg-accent-soft"
                : "border-line bg-surface-low"
            }`}
          >
            {redactMessage.text}
          </p>
        ) : null}

        {redactionGameId ? (
          <div className="mt-6 border-t border-line pt-4">
            <h3 className="font-display text-headline-sm text-ink">
              {t("admin.privacy.redactions.title", { gameId: redactionGameId })}
            </h3>
            {redactions.length === 0 ? (
              <p className="mt-2 font-body text-body-sm text-ink-muted">
                {t("admin.privacy.redactions.empty")}
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto border border-line">
                <table className="w-full min-w-[40rem] border-collapse">
                  <thead>
                    <tr className="bg-surface-low">
                      <th className={LABEL}>{t("admin.privacy.redactions.field")}</th>
                      <th className={LABEL}>{t("admin.privacy.redactions.reason")}</th>
                      <th className={LABEL}>{t("admin.privacy.redactions.date")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {redactions.map((redaction) => (
                      <tr
                        key={`${redaction.eventId}-${redaction.fieldPath}`}
                      >
                        <td className={CELL}>
                          {redactionFieldLabel(redaction.fieldPath, t)}
                        </td>
                        <td className={CELL}>{redaction.reason}</td>
                        <td className={CELL}>
                          {when(redaction.createdAt, locale)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {confirming && selected ? (
        <ConfirmDialog
          titleId="privacy-confirm-title"
          descriptionId="privacy-confirm-body"
          busy={redacting}
          fallbackFocusSelector="#privacy-search"
          onCancel={() => setConfirming(false)}
        >
          <h2
            id="privacy-confirm-title"
            className="font-display text-headline-sm uppercase text-ink"
          >
            {t("admin.privacy.confirm.title")}
          </h2>
          <p id="privacy-confirm-body" className="mt-3 font-body text-body-md text-ink">
            {t("admin.privacy.confirm.body", {
              field: redactionFieldLabel(selected.field, t),
              seq: selected.seq,
            })}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              className={DANGER}
              disabled={redacting}
              onClick={() => void handleRedact()}
            >
              {redacting
                ? t("admin.privacy.pending")
                : t("admin.privacy.confirm.action")}
            </button>
            <button
              type="button"
              className={BUTTON}
              disabled={redacting}
              onClick={() => setConfirming(false)}
            >
              {t("admin.privacy.cancel")}
            </button>
          </div>
        </ConfirmDialog>
      ) : null}
    </section>
  );
}
