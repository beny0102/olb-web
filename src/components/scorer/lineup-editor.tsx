"use client";

import { useI18n } from "@/components/i18n-provider";
import { nextBatterPosition } from "@/lib/scorer/lineup";
import { fieldingPosition } from "@/lib/scorer/roster";
import { uuid7 } from "@/lib/scorer/uuid7";
import type { FieldingPosition, Lineup, Player, RosterPlayer } from "@/lib/scorer/types";

const POSITIONS: FieldingPosition[] = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "DH"];

interface LineupEditorProps {
  title: string;
  lineup: Lineup;
  onChange: (lineup: Lineup) => void;
  errors?: string[];
  disabled?: boolean;
  /** A league roster turns on the “Cargar plantilla” shortcut. */
  roster?: RosterPlayer[];
  onLoadRoster?: () => void;
  rosterError?: string | null;
}

/** Nine to twelve batting slots with a fielding position and one pitcher. */
export function LineupEditor({
  title,
  lineup,
  onChange,
  errors = [],
  disabled = false,
  roster,
  onLoadRoster,
  rosterError = null,
}: LineupEditorProps) {
  const { t } = useI18n();

  function playerLabel(player: Player): string {
    return player.name.trim() || t("scorer.player.numbered", { number: player.battingSlot });
  }

  function updatePlayer(id: string, patch: Partial<Player>): void {
    onChange({
      ...lineup,
      players: lineup.players.map((player) =>
        player.id === id ? { ...player, ...patch } : player,
      ),
    });
  }

  function addBatter(): void {
    if (lineup.players.length >= 12) return;
    onChange({
      ...lineup,
      players: [
        ...lineup.players,
        {
          id: uuid7(),
          name: "",
          position: nextBatterPosition(lineup.players),
          battingSlot: lineup.players.length + 1,
        },
      ],
    });
  }

  function removeBatter(id: string): void {
    if (lineup.players.length <= 9) return;
    const players = lineup.players
      .filter((player) => player.id !== id)
      .map((player, index) => ({ ...player, battingSlot: index + 1 }));
    onChange({
      ...lineup,
      players,
      pitcherId: lineup.pitcherId === id ? "" : lineup.pitcherId,
    });
  }

  // With the DH rule the pitcher is not one of the nine to twelve batters, so the
  // roster's pitchers must stay selectable without entering the batting order.
  const benchPitchers = (roster ?? []).filter(
    (player) =>
      fieldingPosition(player.position) === "1" &&
      !lineup.players.some((entry) => entry.id === player.id),
  );

  return (
    <section className="border border-line-strong bg-raised">
      <header className="flex flex-wrap items-center justify-between gap-space-sm border-b border-line px-space-md py-space-sm">
        <h2 className="font-display text-headline-sm text-ink">{title}</h2>
        {roster && onLoadRoster ? (
          <button
            type="button"
            disabled={disabled}
            onClick={onLoadRoster}
            className="inline-flex min-h-12 items-center justify-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent disabled:opacity-60"
          >
            {t("scorer.lineup.loadRoster")}
          </button>
        ) : null}
      </header>

      <fieldset disabled={disabled} className="px-space-md py-space-md">
        <div
          className="mb-space-sm grid grid-cols-[1.75rem_minmax(0,1fr)_4.75rem_2rem] items-center gap-space-sm"
          aria-hidden="true"
        >
          <span />
          <span className="font-label-caps text-label-caps uppercase text-ink-muted">
            {t("scorer.lineup.batter")}
          </span>
          <span className="font-label-caps text-label-caps uppercase text-ink-muted">
            {t("scorer.lineup.positionShort")}
          </span>
          <span />
        </div>
        <div className="space-y-space-sm">
          {lineup.players.map((player) => (
            <div
              key={player.id}
              className="grid grid-cols-[1.75rem_minmax(0,1fr)_4.75rem_2rem] items-center gap-space-sm"
            >
              <span className="score-num font-tabular-stats text-tabular-stats text-ink-muted">
                {player.battingSlot}
              </span>
              <input
                type="text"
                value={player.name}
                maxLength={60}
                required
                disabled={disabled}
                placeholder={t("scorer.lineup.namePlaceholder")}
                aria-label={t("scorer.lineup.batterNameAria", {
                  title,
                  slot: player.battingSlot,
                })}
                onChange={(event) => updatePlayer(player.id, { name: event.target.value })}
                className="min-h-12 w-full rounded-none border border-line-strong bg-surface px-space-sm font-body text-body-md text-ink placeholder:text-ink-muted focus:border-accent disabled:bg-surface-low"
              />
              <select
                value={player.position}
                disabled={disabled}
                aria-label={t("scorer.lineup.batterPositionAria", {
                  title,
                  slot: player.battingSlot,
                })}
                onChange={(event) =>
                  updatePlayer(player.id, {
                    position: event.target.value as FieldingPosition,
                  })
                }
                className="score-num min-h-12 w-full rounded-none border border-line-strong bg-surface px-space-xs font-tabular-stats text-tabular-stats text-ink focus:border-accent disabled:bg-surface-low"
              >
                {POSITIONS.map((position) => (
                  <option key={position} value={position}>
                    {position}
                  </option>
                ))}
              </select>
              {lineup.players.length > 9 ? (
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={t("scorer.lineup.removeBatter", {
                    slot: player.battingSlot,
                  })}
                  onClick={() => removeBatter(player.id)}
                  className="min-h-12 rounded-none border border-line-strong font-body text-body-md text-ink hover:border-accent hover:text-accent disabled:opacity-60"
                >
                  −
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
        </div>

        {lineup.players.length < 12 ? (
          <button
            type="button"
            disabled={disabled}
            onClick={addBatter}
            className="mt-space-sm inline-flex min-h-12 w-full items-center justify-center rounded-none border border-dashed border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent disabled:opacity-60"
          >
            {t("scorer.lineup.addBatter")}
          </button>
        ) : null}

        <label className="mt-space-md block border-t border-line pt-space-md">
          <span className="font-label-caps text-label-caps uppercase text-ink-muted">
            {t("scorer.lineup.pitcher")}
          </span>
          <select
            value={lineup.pitcherId}
            disabled={disabled}
            aria-label={t("scorer.lineup.pitcherAria", { title })}
            onChange={(event) => onChange({ ...lineup, pitcherId: event.target.value })}
            className="mt-space-xs min-h-12 w-full rounded-none border border-line-strong bg-surface px-space-sm font-body text-body-md text-ink focus:border-accent disabled:bg-surface-low"
          >
            <option value="">{t("scorer.lineup.choosePitcher")}</option>
            {lineup.players.map((player) => (
              <option key={player.id} value={player.id}>
                {player.battingSlot}. {playerLabel(player)}
              </option>
            ))}
            {benchPitchers.map((player) => (
              <option key={player.id} value={player.id}>
                {player.name.trim() || t("scorer.lineup.pitcher")} · {player.position}
              </option>
            ))}
          </select>
        </label>

        {rosterError ? (
          <p
            role="alert"
            className="mt-space-md border-l-4 border-accent bg-accent-soft px-space-sm py-space-sm font-body text-body-sm text-ink"
          >
            {rosterError}
          </p>
        ) : null}

        {errors.length > 0 ? (
          <ul
            role="alert"
            className="mt-space-md space-y-space-xs border-l-4 border-accent bg-accent-soft px-space-sm py-space-sm"
          >
            {errors.map((error) => (
              <li key={error} className="font-body text-body-sm text-ink">
                {error}
              </li>
            ))}
          </ul>
        ) : null}
      </fieldset>
    </section>
  );
}
