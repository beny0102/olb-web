"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
  clearOfflineData,
  offlineDataCounts,
  type OfflineDataCounts,
} from "@/lib/scorer/local-data";
import { exportLocalBundle } from "@/lib/scorer/transfer";

export interface DeleteOfflineDataProps {
  /** Re-read whatever the page shows after the database is emptied. */
  onDeleted: () => void;
}

/**
 * Explicit local-data removal for a shared device. Counts are read from the
 * store; nothing is deleted until the scorer confirms twice. Export stays
 * available while the data still exists.
 */
export function DeleteOfflineData({ onDeleted }: DeleteOfflineDataProps) {
  const { t } = useI18n();
  const [counts, setCounts] = useState<OfflineDataCounts>({
    games: 0,
    pending: 0,
    failed: 0,
  });
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setCounts(await offlineDataCounts());
    } catch {
      // A closed database is reported when the user acts, not as a crash.
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    // A sync or another scorer screen can change the counts while this panel
    // stays mounted; keep its warning and buttons honest.
    const handleChange = () => void refresh();
    window.addEventListener("olb-local-change", handleChange);
    window.addEventListener("olb-sync-complete", handleChange);
    window.addEventListener("olb-local-data-cleared", handleChange);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("olb-local-change", handleChange);
      window.removeEventListener("olb-sync-complete", handleChange);
      window.removeEventListener("olb-local-data-cleared", handleChange);
    };
  }, [refresh]);

  async function exportGames() {
    setBusy(true);
    setMessage(null);
    try {
      const bundle = await exportLocalBundle();
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `olb-juegos-locales-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage(t("scorer.offlineData.exported"));
    } catch {
      setMessage(t("scorer.offlineData.exportError"));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setMessage(null);
    try {
      await clearOfflineData();
      setCounts({ games: 0, pending: 0, failed: 0 });
      setConfirming(false);
      setMessage(t("scorer.offlineData.deleted"));
      onDeleted();
    } catch {
      setMessage(t("scorer.offlineData.deleteError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="offline-data-heading"
      className="border border-line-strong bg-surface-raised"
    >
      <header className="flex flex-wrap items-center justify-between gap-space-sm border-b border-line px-space-md py-space-sm">
        <h2
          id="offline-data-heading"
          className="font-display text-headline-sm text-ink"
        >
          {t("scorer.offlineData.title")}
        </h2>
        <span className="border border-line px-2 py-1 font-label-caps text-label-caps uppercase text-ink-muted">
          {t("scorer.offlineData.badge")}
        </span>
      </header>
      <div className="space-y-space-sm p-space-md">
        <p className="font-body text-body-sm text-ink-muted">
          {t("scorer.offlineData.intro")}
        </p>
        <p className="font-body text-body-md text-ink">
          {t("scorer.offlineData.counts", {
            games: counts.games,
            pending: counts.pending,
            failed: counts.failed,
          })}
        </p>

        {confirming ? (
          <div className="border border-accent bg-accent-soft p-space-sm">
            <p className="font-body text-body-sm text-ink">
              {t("scorer.offlineData.confirm")}
            </p>
            <div className="mt-space-sm flex flex-wrap gap-space-xs">
              <button
                type="button"
                onClick={() => void remove()}
                disabled={busy}
                className="border border-accent bg-accent px-space-sm py-1 font-label-caps text-label-caps uppercase text-surface disabled:opacity-60"
              >
                {t("scorer.offlineData.confirmAction")}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                disabled={busy}
                className="border border-line-strong px-space-sm py-1 font-label-caps text-label-caps uppercase text-ink disabled:opacity-60"
              >
                {t("scorer.offlineData.cancel")}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-space-xs">
            <button
              type="button"
              onClick={() => setConfirming(true)}
              disabled={busy || counts.games === 0}
              className="border border-line-strong px-space-sm py-1 font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent disabled:opacity-60"
            >
              {t("scorer.offlineData.delete")}
            </button>
            <button
              type="button"
              onClick={() => void exportGames()}
              disabled={busy || counts.games === 0}
              className="border border-line-strong px-space-sm py-1 font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent disabled:opacity-60"
            >
              {t("scorer.offlineData.export")}
            </button>
          </div>
        )}

        {message ? (
          <p role="status" className="font-body text-body-sm text-ink-muted">
            {message}
          </p>
        ) : null}
      </div>
    </section>
  );
}
