"use client";

import { useI18n } from "@/components/i18n-provider";
import type { OutcomeCode } from "@/lib/scorer/scoring";

interface OutcomePadProps {
  onSelect: (code: OutcomeCode) => void;
  onCancel: () => void;
  disabled?: boolean;
}

const buttonClass =
  "min-h-16 rounded-none border border-line-strong bg-raised px-space-sm font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent active:bg-surface-low disabled:opacity-60";

const options: Array<{ code: OutcomeCode; key: string }> = [
  { code: "out", key: "scorer.outcome.out" },
  { code: "1B", key: "scorer.outcome.single" },
  { code: "2B", key: "scorer.outcome.double" },
  { code: "3B", key: "scorer.outcome.triple" },
  { code: "HR", key: "scorer.outcome.homeRun" },
  { code: "E", key: "scorer.outcome.error" },
  { code: "FC", key: "scorer.outcome.fieldersChoice" },
  { code: "DP", key: "scorer.outcome.doublePlay" },
  { code: "SAC", key: "scorer.outcome.sacrifice" },
];

/** The outcome of a ball in play. The X pitch is not logged until one is chosen. */
export function OutcomePad({ onSelect, onCancel, disabled = false }: OutcomePadProps) {
  const { t } = useI18n();

  return (
    <section className="border border-line-strong bg-surface-low p-space-sm">
      <p className="mb-space-sm font-label-caps text-label-caps uppercase text-ink-muted">
        {t("scorer.outcome.title")}
      </p>
      <div className="grid grid-cols-2 gap-space-sm">
        {options.map((option) => (
          <button
            key={option.code}
            type="button"
            className={buttonClass}
            onClick={() => onSelect(option.code)}
            disabled={disabled}
          >
            {t(option.key)}
          </button>
        ))}
        <button
          type="button"
          className={`${buttonClass} col-span-2 border-line text-ink-muted`}
          onClick={onCancel}
          disabled={disabled}
        >
          {t("common.cancel")}
        </button>
      </div>
    </section>
  );
}
