"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
  clearOfflineData,
  offlineDataCounts,
  syncAllGames,
  type OfflineDataCounts,
} from "@/lib/scorer/local-data";
import { exportLocalBundle } from "@/lib/scorer/transfer";
import { useAuth } from "./auth-provider";

export interface LogoutButtonProps {
  className?: string;
  onLoggedOut?: () => void;
}

/**
 * Logout with the local-data guard. Rosters and synced games are personal
 * data and always go; pending or failed plays block until the user syncs,
 * exports or explicitly confirms deletion.
 */
export function LogoutButton({ className, onLoggedOut }: LogoutButtonProps) {
  const { t } = useI18n();
  const { logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState<OfflineDataCounts | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function leave() {
    setBusy(true);
    try {
      await logout();
      setOpen(false);
      onLoggedOut?.();
      router.replace("/score");
    } catch {
      // A play landed after the dialog probed the outbox, or the outbox could
      // not be read. Keep the session and reopen the guard either way instead
      // of dropping local data.
      const next = await offlineDataCounts().catch(() => null);
      setCounts(next);
      setOpen(true);
      setMessage(
        next
          ? t("scorer.logout.remaining", {
              pending: next.pending,
              failed: next.failed,
            })
          : t("scorer.logout.checkError"),
      );
    } finally {
      setBusy(false);
    }
  }

  async function request() {
    setBusy(true);
    setMessage(null);
    try {
      const next = await offlineDataCounts().catch(() => null);
      if (!next) {
        setMessage(t("scorer.logout.checkError"));
        return;
      }
      if (next.pending === 0 && next.failed === 0) {
        await leave();
        return;
      }
      setCounts(next);
      setOpen(true);
    } finally {
      setBusy(false);
    }
  }

  async function syncNow() {
    setBusy(true);
    setMessage(null);
    try {
      const result = await syncAllGames();
      const next = await offlineDataCounts();
      setCounts(next);
      if (next.pending === 0 && next.failed === 0) {
        await leave();
        return;
      }
      setMessage(
        result.error ??
          t("scorer.logout.remaining", {
            pending: next.pending,
            failed: next.failed,
          }),
      );
    } catch {
      setMessage(t("scorer.logout.checkError"));
    } finally {
      setBusy(false);
    }
  }

  async function exportNow() {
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
      anchor.download = `olb-juegos-locales-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage(t("scorer.logout.exported"));
    } catch {
      setMessage(t("scorer.failed.exportError"));
    } finally {
      setBusy(false);
    }
  }

  async function deleteAnyway() {
    setBusy(true);
    setMessage(null);
    try {
      await clearOfflineData();
      await leave();
    } catch {
      setMessage(t("scorer.offlineData.deleteError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void request()}
        disabled={busy}
        className={
          className ??
          "inline-flex min-h-12 items-center justify-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent disabled:opacity-60"
        }
      >
        {busy && !open ? t("scorer.session.leaving") : t("scorer.session.logout")}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-band/70 p-space-md"
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="scorer-logout-title"
            className="w-full max-w-lg border border-line-strong bg-surface p-space-lg"
          >
            <h2
              id="scorer-logout-title"
              className="font-display text-headline-sm text-ink"
            >
              {t("scorer.logout.title")}
            </h2>
            <p className="mt-space-sm font-body text-body-md text-ink">
              {t("scorer.logout.intro", {
                pending: counts?.pending ?? 0,
                failed: counts?.failed ?? 0,
              })}
            </p>

            <div className="mt-space-md flex flex-col gap-space-sm">
              {confirmDelete ? (
                <div className="border border-accent bg-accent-soft p-space-sm">
                  <p className="font-body text-body-sm text-ink">
                    {t("scorer.logout.deleteConfirm")}
                  </p>
                  <div className="mt-space-sm flex flex-wrap gap-space-sm">
                    <button
                      type="button"
                      onClick={() => void deleteAnyway()}
                      disabled={busy}
                      className="border border-accent bg-accent px-space-md py-2 font-label-caps text-label-caps uppercase text-surface disabled:opacity-60"
                    >
                      {t("scorer.logout.deleteForever")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      disabled={busy}
                      className="border border-line-strong px-space-md py-2 font-label-caps text-label-caps uppercase text-ink disabled:opacity-60"
                    >
                      {t("scorer.failed.cancel")}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-space-sm">
                  <button
                    type="button"
                    onClick={() => void syncNow()}
                    disabled={busy}
                    className="border border-line-strong bg-surface-raised px-space-md py-2 font-label-caps text-label-caps uppercase text-ink disabled:opacity-60"
                  >
                    {t("scorer.logout.syncNow")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void exportNow()}
                    disabled={busy}
                    className="border border-line-strong bg-surface-raised px-space-md py-2 font-label-caps text-label-caps uppercase text-ink disabled:opacity-60"
                  >
                    {t("scorer.logout.export")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    disabled={busy}
                    className="border border-accent px-space-md py-2 font-label-caps text-label-caps uppercase text-accent disabled:opacity-60"
                  >
                    {t("scorer.logout.delete")}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={busy}
                className="self-start font-label-caps text-label-caps uppercase text-ink-muted underline-offset-2 hover:text-accent disabled:opacity-60"
              >
                {t("scorer.logout.cancel")}
              </button>
            </div>

            {message ? (
              <p role="status" className="mt-space-sm font-body text-body-sm text-ink-muted">
                {message}
              </p>
            ) : null}
          </section>
        </div>
      ) : null}
    </>
  );
}
