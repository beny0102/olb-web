"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { callLabel } from "@/lib/format";
import { buildPitch } from "@/lib/pitch-track";
import type { Event } from "@/lib/types";

function PitchSceneLoading() {
  const { t } = useI18n();
  return (
    <div role="status" className="absolute inset-0 grid place-items-center bg-band">
      <span className="font-label-caps text-label-caps uppercase text-band-ink/70">
        {t("portal.pitch.loading")}
      </span>
    </div>
  );
}

const PitchScene = dynamic(() => import("./pitch-scene"), {
  ssr: false,
  loading: () => <PitchSceneLoading />,
});

type PitchEvent = Extract<Event, { type: "pitch" }>;

export function PitchViewer({ pitch }: { pitch: PitchEvent | null }) {
  const { t } = useI18n();
  const [replay, setReplay] = useState(0);
  const track = useMemo(() => (pitch ? buildPitch(pitch.payload.call) : null), [pitch]);

  useEffect(() => {
    if (pitch) setReplay((value) => value + 1);
  }, [pitch?.id]);

  if (!pitch || !track) {
    return (
      <section
        className="overflow-hidden border border-line-strong bg-raised"
        aria-label={t("portal.pitch.label")}
      >
        <header className="border-b border-line px-5 py-3">
          <h2 className="font-display text-title-md uppercase text-ink">
            {t("portal.pitch.title")}
          </h2>
        </header>
        <div className="grid aspect-[4/3] place-items-center bg-surface-low">
          <p className="font-label-caps text-label-caps uppercase text-ink-muted">
            {t("portal.pitch.empty")}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      className="overflow-hidden border border-line-strong bg-raised"
      aria-label={t("portal.pitch.label")}
    >
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="font-display text-title-md uppercase text-ink">
          {t("portal.pitch.title")}
        </h2>
        <span className="border border-line-strong px-2 py-0.5 font-label-caps text-label-caps uppercase text-ink-muted">
          {t("portal.pitch.synthetic")}
        </span>
      </header>

      <div className="relative aspect-[4/3] bg-band">
        <PitchScene samples={track.samples} replayKey={replay} />

        <div className="pointer-events-none absolute left-4 top-4">
          <p className="score-num font-display text-headline-md text-band-ink">
            {track.speedKph}
            <span className="ml-1 font-label-caps text-label-caps uppercase text-band-ink/70">
              km/h
            </span>
          </p>
          <p className="font-body text-body-sm text-band-ink/70">
            {t("portal.pitch.break", { distance: track.breakCm })}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReplay((value) => value + 1)}
          className="absolute bottom-3 right-3 border border-band-ink/20 bg-band px-3 py-1.5 font-label-caps text-label-caps uppercase text-band-ink transition-colors hover:border-accent"
        >
          {t("portal.pitch.replay")}
        </button>
      </div>

      <footer className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 font-body text-body-sm text-ink-muted">
        <span>
          {pitch
            ? `${callLabel(pitch.payload.call, t)} · ${pitch.payload.count.balls}-${pitch.payload.count.strikes}`
            : t("portal.pitch.none")}
        </span>
        <span className="font-label-caps text-label-caps uppercase">
          {t("portal.pitch.view")}
        </span>
      </footer>
    </section>
  );
}
