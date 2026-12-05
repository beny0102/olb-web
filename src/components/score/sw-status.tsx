"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
  SCORE_CACHE_NAME,
  SCORE_SW_EVENT,
  SCORE_SW_SKIP_WAITING,
} from "@/lib/score";

type SwStatus =
  | "pending"
  | "offline-ready"
  | "active"
  | "update-ready"
  | "unsupported"
  | "error";

const LABEL_KEYS: Record<SwStatus, string> = {
  pending: "scorer.sw.pending",
  "offline-ready": "scorer.sw.offlineReady",
  active: "scorer.sw.active",
  "update-ready": "scorer.sw.updateReady",
  unsupported: "scorer.sw.unsupported",
  error: "scorer.sw.error",
};

const TONES: Record<SwStatus, string> = {
  pending: "border-line-strong bg-surface-raised text-ink-muted",
  "offline-ready": "border-gold bg-band text-band-ink",
  active: "border-line-strong bg-surface-raised text-ink",
  "update-ready": "border-gold bg-surface-raised text-ink",
  unsupported: "border-line-strong bg-surface-low text-ink-muted",
  error: "border-accent bg-accent-soft text-ink",
};

export function ScoreSwStatus() {
  const { t } = useI18n();
  const [status, setStatus] = useState<SwStatus>("pending");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const supported = "serviceWorker" in navigator;

    async function refresh() {
      if (!supported) {
        if (!cancelled) setStatus("unsupported");
        return;
      }

      const controlled = Boolean(navigator.serviceWorker.controller);
      let cached = false;

      try {
        cached = typeof caches !== "undefined" && (await caches.has(SCORE_CACHE_NAME));
      } catch {
        cached = false;
      }

      if (cancelled) return;
      setStatus(controlled && cached ? "offline-ready" : controlled ? "active" : "pending");
    }

    function onScoreWorkerEvent(event: Event) {
      const state = (event as CustomEvent<{ state?: string }>).detail?.state;
      if (state === "error") {
        setStatus("error");
        return;
      }
      if (state === "unsupported") {
        setStatus("unsupported");
        return;
      }
      if (state === "update-ready") {
        setStatus("update-ready");
        return;
      }
      void refresh();
    }

    void refresh();

    if (supported) {
      navigator.serviceWorker.addEventListener("controllerchange", refresh);
    }
    window.addEventListener(SCORE_SW_EVENT, onScoreWorkerEvent);
    window.addEventListener("online", refresh);

    return () => {
      cancelled = true;
      if (supported) {
        navigator.serviceWorker.removeEventListener("controllerchange", refresh);
      }
      window.removeEventListener(SCORE_SW_EVENT, onScoreWorkerEvent);
      window.removeEventListener("online", refresh);
    };
  }, []);

  async function applyUpdate() {
    if (updating) return;
    setUpdating(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      if (!registration.waiting) {
        setUpdating(false);
        return;
      }
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        () => window.location.reload(),
        { once: true },
      );
      registration.waiting.postMessage({ type: SCORE_SW_SKIP_WAITING });
    } catch {
      setUpdating(false);
    }
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <p
        data-sw-status={status}
        role="status"
        className={`inline-flex items-center gap-2 border px-2 py-1 font-label-caps text-label-caps uppercase ${TONES[status]}`}
      >
        <span className={`size-1.5 ${status === "offline-ready" || status === "update-ready" ? "bg-gold" : status === "error" ? "bg-accent" : "bg-ink-muted"}`} />
        {t(LABEL_KEYS[status])}
      </p>
      {status === "update-ready" ? (
        <button
          type="button"
          onClick={() => void applyUpdate()}
          disabled={updating}
          className="border border-gold bg-surface-raised px-2 py-1 font-label-caps text-label-caps text-ink uppercase disabled:opacity-60"
        >
          {t(updating ? "scorer.sw.updating" : "scorer.sw.updateNow")}
        </button>
      ) : null}
    </div>
  );
}
