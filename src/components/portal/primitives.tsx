import type { ReactNode } from "react";
import type { GameStatus, GameState } from "@/lib/types";
import { inningLabel } from "@/lib/format";
import type { Translate } from "@/lib/i18n/types";

const STATUS_TONE: Record<GameStatus, string> = {
  scheduled: "border border-line-strong bg-raised text-ink-muted",
  live: "bg-accent text-band-ink",
  final: "bg-band text-band-ink",
  suspended: "bg-gold text-band",
  forfeit: "bg-ink text-band-ink",
};

export function StatusBadge({
  status,
  label,
  suffix,
}: {
  status: GameStatus;
  label: string;
  suffix?: string | null;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-label-caps text-label-caps uppercase ${STATUS_TONE[status]}`}
    >
      {status === "live" ? <span className="size-1.5 bg-band-ink" /> : null}
      {label}
      {suffix ? <span className="opacity-80">· {suffix}</span> : null}
    </span>
  );
}

export function InningMark({
  state,
  closedInning,
  t,
}: {
  state: GameState | null;
  closedInning?: number | null;
  t: Translate;
}) {
  if (!state) return <span>{t("portal.common.noState")}</span>;
  if (state.status === "final") {
    return (
      <span>{t("portal.inning.final", { inning: closedInning ?? state.inning })}</span>
    );
  }
  if (state.status === "scheduled") {
    return <span>{t("portal.inning.scheduled")}</span>;
  }
  if (state.status === "suspended") {
    return (
      <span>{t("portal.inning.suspended", { inning: inningLabel(state, t) })}</span>
    );
  }
  return <span>{inningLabel(state, t)}</span>;
}

export function SectionHeader({
  kicker,
  title,
  action,
  id,
}: {
  kicker: string;
  title: string;
  action?: ReactNode;
  id?: string;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 border-b border-line pb-4 md:flex-row md:items-end md:justify-between">
      <div>
        <span className="block font-label-caps text-label-caps uppercase text-accent">
          {kicker}
        </span>
        <h2
          id={id}
          className="mt-1 font-display text-headline-md uppercase text-ink sm:text-headline-lg"
        >
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

export function Arrow() {
  return <span aria-hidden="true">→</span>;
}
