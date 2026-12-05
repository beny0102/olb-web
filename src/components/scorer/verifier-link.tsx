"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useI18n } from "@/components/i18n-provider";

interface VerifierLinkProps {
  gameId: string;
}

const subscribeOrigin = () => () => {};
const originSnapshot = () => window.location.origin;
const originServerSnapshot = () => null;

/**
 * The absolute link a spotter opens on a second device. The origin is read
 * after hydration, so server and client render the same placeholder first.
 */
export function VerifierLink({ gameId }: VerifierLinkProps) {
  const { t } = useI18n();
  const origin = useSyncExternalStore(subscribeOrigin, originSnapshot, originServerSnapshot);
  const path = `/score/${encodeURIComponent(gameId)}/verify`;
  const url = origin ? `${origin}${path}` : null;
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  async function copy(): Promise<void> {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // A browser without clipboard permission keeps the URL selectable.
    }
  }

  return (
    <section
      aria-label={t("scorer.verifierLink.title")}
      className="border border-line bg-raised px-space-md py-space-sm"
    >
      <p className="font-label-caps text-label-caps uppercase text-ink-muted">
        {t("scorer.verifierLink.title")}
      </p>
      <div className="mt-space-xs flex flex-wrap items-center justify-between gap-space-sm">
        {url ? (
          <a
            href={url}
            className="min-w-0 break-all font-body text-body-sm text-ink underline decoration-line-strong underline-offset-2 hover:text-accent"
          >
            {url}
          </a>
        ) : (
          <span className="min-w-0 break-all font-body text-body-sm text-ink-muted">
            {t("scorer.verifierLink.opening")}
          </span>
        )}
        <button
          type="button"
          onClick={() => void copy()}
          disabled={!url}
          className="inline-flex min-h-12 items-center justify-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent disabled:opacity-50"
        >
          {copied ? t("scorer.verifierLink.copied") : t("scorer.verifierLink.copy")}
        </button>
      </div>
    </section>
  );
}
