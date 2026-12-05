"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { APP_TIME_ZONE, LOCALE_TAG } from "@/lib/i18n/config";
import {
  AdminApiError,
  deleteGame,
  updateGame,
} from "@/lib/admin-api";
import {
  gameDeleteErrorMessage,
  gameReschedulePayload,
  gameStatusLabel,
  toDateTimeLocalValue,
} from "@/lib/admin";
import { scoreGamePath } from "@/lib/score";
import type { LeagueGame } from "@/lib/types";
import { Field, FormMessage, type Message } from "../shared/primitives";
import { FORM_INPUT as INPUT, SMALL_BUTTON, SMALL_DANGER } from "../shared/styles";
import { adminErrorText } from "../shared/admin-error";

function formatTimestamp(value: string | null, localeTag: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(localeTag, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: APP_TIME_ZONE,
  }).format(date);
}

export function GameRow({
  token,
  game,
  onChanged,
}: {
  token: string;
  game: LeagueGame;
  onChanged: () => void;
}) {
  const { locale, t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [scheduledStart, setScheduledStart] = useState(
    toDateTimeLocalValue(game.scheduledStart),
  );
  const [venue, setVenue] = useState(game.venue ?? "");

  function beginEdit() {
    setScheduledStart(toDateTimeLocalValue(game.scheduledStart));
    setVenue(game.venue ?? "");
    setMessage(null);
    setConfirming(false);
    setEditing(true);
  }

  function beginCancel() {
    setMessage(null);
    setEditing(false);
    setConfirming(true);
  }

  async function handleReschedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      await updateGame(
        token,
        game.id,
        gameReschedulePayload({ scheduledStart, venue }),
      );
      setEditing(false);
      setMessage({ kind: "ok", text: t("admin.game.row.rescheduled") });
      onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: adminErrorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleCancel() {
    setPending(true);
    setMessage(null);
    try {
      await deleteGame(token, game.id);
      setConfirming(false);
      onChanged();
    } catch (error) {
      setConfirming(false);
      setMessage({
        kind: "error",
        text:
          error instanceof AdminApiError && error.status === 409
            ? gameDeleteErrorMessage(error.detail, t)
            : adminErrorText(error, t),
      });
    } finally {
      setPending(false);
    }
  }

  const scheduled = game.status === "scheduled";

  return (
    <li
      data-testid={`game-row-${game.id}`}
      className="border-b border-line py-3 last:border-b-0"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="font-body text-body-sm text-ink">
            {game.awayTeam} @ {game.homeTeam}
          </div>
          <div className="mt-0.5 font-label-caps text-label-caps uppercase text-ink-muted">
            {[
              gameStatusLabel(game.status, t),
              formatTimestamp(game.scheduledStart, LOCALE_TAG[locale]),
              game.venue,
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
          <div className="mt-0.5 truncate font-mono text-[11px] text-ink-muted" title={game.id}>
            {game.id}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 md:shrink-0">
          <Link href={scoreGamePath(game.id)} className={SMALL_BUTTON}>
            {t("admin.game.row.score")}
          </Link>
          {scheduled && !editing && !confirming ? (
            <>
              <button type="button" className={SMALL_BUTTON} onClick={beginEdit}>
                {t("admin.game.row.reschedule")}
              </button>
              <button type="button" className={SMALL_DANGER} onClick={beginCancel}>
                {t("admin.game.row.cancel")}
              </button>
            </>
          ) : null}
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleReschedule} className="mt-3 border-t border-line pt-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t("admin.game.row.newStart")} htmlFor={`game-${game.id}-start`}>
              <input
                id={`game-${game.id}-start`}
                type="datetime-local"
                step={1}
                required
                value={scheduledStart}
                onChange={(event) => setScheduledStart(event.target.value)}
                className={INPUT}
              />
            </Field>
            <Field label={t("admin.game.row.newVenue")} htmlFor={`game-${game.id}-venue`}>
              <input
                id={`game-${game.id}-venue`}
                maxLength={200}
                value={venue}
                onChange={(event) => setVenue(event.target.value)}
                className={INPUT}
                placeholder={t("admin.game.row.venuePlaceholder")}
              />
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="submit" disabled={pending} className={SMALL_BUTTON}>
              {pending ? t("admin.common.saving") : t("admin.common.saveChanges")}
            </button>
            <button
              type="button"
              disabled={pending}
              className={SMALL_BUTTON}
              onClick={() => {
                setEditing(false);
                setMessage(null);
              }}
            >
              {t("admin.common.discard")}
            </button>
          </div>
        </form>
      ) : null}

      {confirming ? (
        <div
          role="alert"
          className="mt-3 border-l-4 border-accent bg-accent-soft px-3 py-2"
        >
          <p className="font-body text-body-sm text-ink">
            {t("admin.game.row.cancelConfirm")}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              className={SMALL_DANGER}
              onClick={() => void handleCancel()}
            >
              {pending
                ? t("admin.game.row.cancelling")
                : t("admin.game.row.cancelYes")}
            </button>
            <button
              type="button"
              disabled={pending}
              className={SMALL_BUTTON}
              onClick={() => setConfirming(false)}
            >
              {t("admin.common.no")}
            </button>
          </div>
        </div>
      ) : null}

      {message ? (
        <div className="mt-3">
          <FormMessage message={message} />
        </div>
      ) : null}
    </li>
  );
}
