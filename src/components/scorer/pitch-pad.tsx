"use client";

import type { PitchPayload } from "@olb/contract/types";
import { useI18n } from "@/components/i18n-provider";

type SimpleCall = Extract<PitchPayload["call"], "B" | "S" | "F" | "T" | "H" | "I">;

interface PitchPadProps {
  onPitch: (call: SimpleCall) => void;
  onInPlay: () => void;
  disabled?: boolean;
}

const buttonClass =
  "min-h-20 rounded-none border border-line-strong bg-raised px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent active:bg-surface-low disabled:opacity-60";

/** The five large tap targets a scorekeeper uses for every pitch. */
export function PitchPad({ onPitch, onInPlay, disabled = false }: PitchPadProps) {
  const { t } = useI18n();

  return (
    <div className="grid grid-cols-2 gap-space-sm">
      <button
        type="button"
        className={buttonClass}
        onClick={() => onPitch("B")}
        disabled={disabled}
      >
        {t("scorer.pitch.ball")}
      </button>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onPitch("S")}
        disabled={disabled}
      >
        {t("scorer.pitch.strike")}
      </button>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onPitch("F")}
        disabled={disabled}
      >
        {t("scorer.pitch.foul")}
      </button>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onPitch("T")}
        disabled={disabled}
      >
        {t("scorer.pitch.foulTip")}
      </button>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onPitch("H")}
        disabled={disabled}
      >
        {t("scorer.pitch.hbp")}
      </button>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onPitch("I")}
        disabled={disabled}
      >
        {t("scorer.pitch.intentional")}
      </button>
      <button
        type="button"
        className={`${buttonClass} col-span-2 border-accent bg-accent text-band-ink hover:bg-band hover:text-band-ink`}
        onClick={onInPlay}
        disabled={disabled}
      >
        {t("scorer.pitch.inPlay")}
      </button>
    </div>
  );
}
