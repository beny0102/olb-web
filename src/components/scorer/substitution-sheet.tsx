"use client";

import { useState } from "react";
import type { SubstitutionPayload } from "@olb/contract/types";
import { useI18n } from "@/components/i18n-provider";
import type {
  FieldingPosition,
  Lineup,
  Player,
  RosterPlayer,
  TeamSide,
} from "@/lib/scorer/types";

export type SubstitutionReason = NonNullable<SubstitutionPayload["reason"]>;

export interface SubstitutionSelection {
  team: TeamSide;
  playerOut: Player;
  playerInId: string | null;
  playerInName: string;
  position: FieldingPosition;
  reason: SubstitutionReason;
}

interface SubstitutionSheetProps {
  teams: { home: string; away: string };
  lineups: { home: Lineup | null; away: Lineup | null };
  rosters?: { home: RosterPlayer[]; away: RosterPlayer[] };
  onSubstitute: (selection: SubstitutionSelection) => void;
  onCancel: () => void;
  disabled?: boolean;
}

const positions: FieldingPosition[] = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "DH",
  "PH",
  "PR",
];

const POSITION_LABELS: Record<FieldingPosition, string> = {
  "1": "P",
  "2": "C",
  "3": "1B",
  "4": "2B",
  "5": "3B",
  "6": "SS",
  "7": "LF",
  "8": "CF",
  "9": "RF",
  DH: "DH",
  PH: "PH",
  PR: "PR",
};

const reasons: SubstitutionReason[] = [
  "tactical",
  "injury",
  "pitch_count",
  "courtesy",
  "reentry",
  "other",
];

const fieldClass =
  "mt-space-xs min-h-12 w-full rounded-none border border-line-strong bg-surface px-space-sm font-body text-body-md text-ink focus:border-accent disabled:bg-surface-low";
const labelClass = "block font-label-caps text-label-caps uppercase text-ink-muted";

/** Pick the player leaving, the player entering and the reason. */
export function SubstitutionSheet({
  teams,
  lineups,
  rosters,
  onSubstitute,
  onCancel,
  disabled = false,
}: SubstitutionSheetProps) {
  const { t } = useI18n();
  const [side, setSide] = useState<TeamSide>("away");
  const [playerOutId, setPlayerOutId] = useState("");
  const [playerInId, setPlayerInId] = useState("");
  const [manualName, setManualName] = useState("");
  const [positionOverride, setPositionOverride] = useState<FieldingPosition | "">("");
  const [reason, setReason] = useState<SubstitutionReason>("tactical");

  const lineup = lineups[side];
  const playerOut =
    lineup?.players.find((player) => player.id === playerOutId) ??
    lineup?.players[0] ??
    null;

  const roster = rosters?.[side] ?? [];
  const inLineup = new Set(lineup?.players.map((player) => player.id) ?? []);
  const available = roster.filter((player) => !inLineup.has(player.id));
  const playerIn =
    available.find((player) => player.id === playerInId) ?? available[0] ?? null;
  const manual = playerInId === "__manual" || (!playerIn && manualName.trim() !== "");
  const position = positionOverride || playerOut?.position || "1";

  function playerLabel(player: Player): string {
    return `${player.battingSlot}. ${player.name.trim() || t("scorer.player.noName")} · ${player.position}`;
  }

  function rosterLabel(player: RosterPlayer): string {
    return [player.jersey ? `#${player.jersey}` : null, player.name, player.position]
      .filter(Boolean)
      .join(" · ");
  }

  function changeSide(next: TeamSide): void {
    setSide(next);
    setPlayerOutId("");
    setPlayerInId("");
    setManualName("");
    setPositionOverride("");
  }

  function changePlayerOut(next: string): void {
    setPlayerOutId(next);
    const player = lineup?.players.find((entry) => entry.id === next);
    setPositionOverride(player?.position ?? "");
  }

  function submit(): void {
    if (!playerOut) return;
    const name = manual ? manualName.trim() : playerIn?.name.trim() ?? "";
    if (name === "") return;

    onSubstitute({
      team: side,
      playerOut,
      playerInId: manual ? null : playerIn?.id ?? null,
      playerInName: name,
      position,
      reason,
    });
  }

  return (
    <section className="border border-line-strong bg-surface-low p-space-sm">
      <p className="mb-space-sm font-label-caps text-label-caps uppercase text-ink-muted">
        {t("scorer.substitution.title")}
      </p>

      <div className="grid gap-space-sm sm:grid-cols-2">
        <label className={labelClass}>
          {t("scorer.substitution.team")}
          <select
            value={side}
            disabled={disabled}
            onChange={(event) => changeSide(event.target.value as TeamSide)}
            className={fieldClass}
          >
            <option value="away">
              {t("scorer.side.away")} · {teams.away}
            </option>
            <option value="home">
              {t("scorer.side.home")} · {teams.home}
            </option>
          </select>
        </label>

        <label className={labelClass}>
          {t("scorer.substitution.out")}
          <select
            value={playerOut?.id ?? ""}
            disabled={disabled || !lineup}
            onChange={(event) => changePlayerOut(event.target.value)}
            className={fieldClass}
          >
            {lineup ? (
              lineup.players.map((player) => (
                <option key={player.id} value={player.id}>
                  {playerLabel(player)}
                </option>
              ))
            ) : (
              <option value="">{t("scorer.substitution.noLineup")}</option>
            )}
          </select>
        </label>

        <label className={labelClass}>
          {t("scorer.substitution.in")}
          <select
            value={manual ? "__manual" : playerIn?.id ?? ""}
            disabled={disabled}
            onChange={(event) => setPlayerInId(event.target.value)}
            className={fieldClass}
          >
            {available.map((player) => (
              <option key={player.id} value={player.id}>
                {rosterLabel(player)}
              </option>
            ))}
            <option value="__manual">{t("scorer.substitution.otherName")}</option>
          </select>
        </label>

        <label className={labelClass}>
          {t("scorer.substitution.position")}
          <select
            value={position}
            disabled={disabled}
            onChange={(event) => setPositionOverride(event.target.value as FieldingPosition)}
            className={fieldClass}
          >
            {positions.map((entry) => (
              <option key={entry} value={entry}>
                {POSITION_LABELS[entry]}
              </option>
            ))}
          </select>
        </label>

        {manual ? (
          <label className={`${labelClass} sm:col-span-2`}>
            {t("scorer.substitution.name")}
            <input
              type="text"
              value={manualName}
              disabled={disabled}
              onChange={(event) => setManualName(event.target.value)}
              className={fieldClass}
              placeholder={t("scorer.substitution.namePlaceholder")}
            />
          </label>
        ) : null}

        <label className={`${labelClass} sm:col-span-2`}>
          {t("scorer.substitution.reason")}
          <select
            value={reason}
            disabled={disabled}
            onChange={(event) => setReason(event.target.value as SubstitutionReason)}
            className={fieldClass}
          >
            {reasons.map((entry) => (
              <option key={entry} value={entry}>
                {t(`scorer.substitution.reasons.${entry}`)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-space-sm flex flex-wrap gap-space-sm">
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !playerOut || (!manual && !playerIn) || (manual && manualName.trim() === "")}
          className="inline-flex min-h-12 flex-1 items-center justify-center rounded-none border border-accent bg-accent px-space-md font-label-caps text-label-caps uppercase text-band-ink hover:bg-band disabled:opacity-50"
        >
          {t("scorer.substitution.submit")}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={disabled}
          className="inline-flex min-h-12 flex-1 items-center justify-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink-muted hover:border-accent hover:text-accent"
        >
          {t("common.cancel")}
        </button>
      </div>
    </section>
  );
}
