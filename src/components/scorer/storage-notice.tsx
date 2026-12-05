"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
  formatBytes,
  requestPersistentStorage,
  type StorageState,
} from "@/lib/scorer/storage";
import { exportLocalBundle } from "@/lib/scorer/transfer";

/**
 * Storage health for the game the scorer just opened. The browser may refuse
 * persistence (private mode, quota policy); the scorer cannot stop that, but
 * it can say so and make exporting part of the routine.
 */
export function StorageNotice() {
  const { t } = useI18n();
  const [state, setState] = useState<StorageState | null>(null);
  const [exported, setExported] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void requestPersistentStorage().then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!state) return null;

  const warning = !state.persisted || state.low;
  if (!warning) {
    return (
      <p className="font-body text-body-sm text-ink-muted">
        {t("scorer.storage.summary", {
          usage: formatBytes(state.usage),
          quota: formatBytes(state.quota),
        })}
      </p>
    );
  }

  async function exportNow() {
    setBusy(true);
    setExported(false);
    try {
      const bundle = await exportLocalBundle();
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `olb-juegos-locales-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setExported(true);
    } catch {
      setExported(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="status"
      className="border border-gold bg-surface-raised px-space-md py-space-sm"
    >
      <p className="font-body text-body-sm text-ink">
        {!state.supported
          ? t("scorer.storage.unsupported")
          : state.low
            ? t("scorer.storage.low", {
                usage: formatBytes(state.usage),
                quota: formatBytes(state.quota),
              })
            : t("scorer.storage.denied")}
      </p>
      {state.supported && !state.low ? (
        <p className="mt-space-xs font-body text-body-sm text-ink-muted">
          {t("scorer.storage.summary", {
            usage: formatBytes(state.usage),
            quota: formatBytes(state.quota),
          })}
        </p>
      ) : null}
      <div className="mt-space-xs flex flex-wrap items-center gap-space-sm">
        <button
          type="button"
          onClick={() => void exportNow()}
          disabled={busy}
          className="border border-line-strong bg-surface-raised px-space-sm py-1 font-label-caps text-label-caps uppercase text-ink disabled:opacity-60"
        >
          {t("scorer.storage.export")}
        </button>
        {exported ? (
          <span className="font-body text-body-sm text-ink-muted">
            {t("scorer.storage.exported")}
          </span>
        ) : null}
      </div>
    </div>
  );
}
