"use client";

import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import type { CourtesyRunnerBase } from "@/lib/scorer/rules";
import type { Player } from "@/lib/scorer/types";

interface CourtesyRunnerSheetProps {
  options: CourtesyRunnerBase[];
  onSelect: (from: "1" | "2" | "3", replacementId: string) => void;
  onCancel: () => void;
  disabled?: boolean;
}

/** Pick a courtesy runner for one occupied base. */
export function CourtesyRunnerSheet({
  options,
  onSelect,
  onCancel,
  disabled = false,
}: CourtesyRunnerSheetProps) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<Record<string, string>>({});

  function playerLabel(player: Player): string {
    return player.name.trim() || t("scorer.player.numbered", { number: player.battingSlot });
  }

  return (
    <section className="border border-line-strong bg-surface-low p-space-sm">
      <p className="mb-space-sm font-label-caps text-label-caps uppercase text-ink-muted">
        {t("scorer.courtesy.title")}
      </p>
      <div className="space-y-space-sm">
        {options.map((option) => {
          const replacement = selected[option.from] ?? option.replacements[0]?.id ?? "";
          return (
            <div key={option.from} className="grid gap-space-sm sm:grid-cols-[7rem_1fr_auto]">
              <span className="flex min-h-12 items-center font-body text-body-md text-ink">
                {t(`scorer.base.${option.from}`)}
              </span>
              <select
                value={replacement}
                disabled={disabled || option.replacements.length === 0}
                aria-label={t("scorer.courtesy.aria", {
                  base: t(`scorer.base.${option.from}`),
                })}
                onChange={(event) =>
                  setSelected((current) => ({ ...current, [option.from]: event.target.value }))
                }
                className="min-h-12 w-full rounded-none border border-line-strong bg-surface px-space-sm font-body text-body-md text-ink focus:border-accent disabled:bg-surface-low"
              >
                {option.replacements.length === 0 ? (
                  <option value="">{t("scorer.courtesy.none")}</option>
                ) : (
                  option.replacements.map((player) => (
                    <option key={player.id} value={player.id}>
                      {player.battingSlot}. {playerLabel(player)}
                    </option>
                  ))
                )}
              </select>
              <button
                type="button"
                disabled={disabled || replacement === ""}
                onClick={() => onSelect(option.from, replacement)}
                className="inline-flex min-h-12 items-center justify-center rounded-none border border-accent bg-accent px-space-md font-label-caps text-label-caps uppercase text-band-ink hover:bg-band disabled:opacity-50"
              >
                {t("scorer.courtesy.place")}
              </button>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        onClick={onCancel}
        disabled={disabled}
        className="mt-space-sm inline-flex min-h-12 w-full items-center justify-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink-muted hover:border-accent hover:text-accent"
      >
        {t("common.cancel")}
      </button>
    </section>
  );
}
