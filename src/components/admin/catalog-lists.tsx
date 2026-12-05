"use client";

import { Fragment, useState, type FormEvent, type ReactNode } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
  adminErrorMessage,
  catalogDeleteErrorMessage,
  competitionUpdatePayload,
  playerDeleteNeedsForce,
  playerUpdatePayload,
  rosterUpdatePayload,
  seasonUpdatePayload,
  teamSeasonUpdatePayload,
  teamUpdatePayload,
  type AdminPlayer,
  type AdminTeam,
} from "@/lib/admin";
import {
  guardianEraseErrorMessage,
  visibleRosterName,
} from "@/lib/admin-privacy";
import {
  AdminApiError,
  deleteCompetition,
  eraseGuardianData,
  deletePlayer,
  deleteRosterEntry,
  deleteSeason,
  deleteTeam,
  deleteTeamSeason,
  grantNameConsent,
  importRoster,
  revokeNameConsent,
  updateCompetition,
  updatePlayer,
  updateRosterEntry,
  updateSeason,
  updateTeam,
  updateTeamSeason,
} from "@/lib/admin-api";
import {
  parseRosterCsv,
  rosterCsvPayload,
  rosterImportErrorMessage,
  rosterActionLabel,
  type RosterImportResult,
  type RosterCsvParseResult,
} from "@/lib/admin-transfer";
import type { Translate } from "@/lib/i18n";
import type {
  LeagueCompetition,
  LeagueRosterEntry,
  LeagueSeason,
  LeagueTeamSeason,
} from "@/lib/types";

type Message = { kind: "ok" | "error"; text: string } | null;

const INPUT =
  "min-h-10 w-full border border-line-strong bg-raised px-2 font-body text-body-sm text-ink outline-none transition-colors focus:border-band disabled:cursor-not-allowed disabled:bg-surface-low disabled:text-ink-muted";
const LABEL = "font-label-caps text-label-caps uppercase text-ink-muted";
const SMALL_BUTTON =
  "inline-flex min-h-9 items-center justify-center border border-line-strong px-3 font-label-caps text-label-caps uppercase text-ink transition-colors hover:border-band disabled:cursor-not-allowed disabled:opacity-60";
const SMALL_DANGER =
  "inline-flex min-h-9 items-center justify-center border border-line-strong px-3 font-label-caps text-label-caps uppercase text-accent transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-60";
const CELL = "border-b border-line px-2 py-2 align-top font-body text-body-sm text-ink";
const HEAD = "border-b border-line-strong px-2 py-2 text-left font-label-caps text-label-caps uppercase text-ink-muted";

function errorText(error: unknown, t: Translate): string {
  return error instanceof AdminApiError
    ? adminErrorMessage(error.status, t)
    : t("admin.error.unexpected");
}

function deleteErrorText(error: unknown, t: Translate): string {
  if (error instanceof AdminApiError) {
    return error.status === 409
      ? catalogDeleteErrorMessage(error.detail, t)
      : adminErrorMessage(error.status, t);
  }
  return t("admin.error.unexpected");
}

function formatDate(value: string | null): string {
  return value ?? "—";
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className={LABEL}>
        {label}
      </label>
      {children}
    </div>
  );
}

function FormMessage({ message }: { message: Message }) {
  if (!message) return null;
  return (
    <p
      role="status"
      aria-live="polite"
      className={
        message.kind === "ok"
          ? "border-l-4 border-band bg-surface-low px-3 py-2 font-body text-body-sm text-ink"
          : "border-l-4 border-accent bg-accent-soft px-3 py-2 font-body text-body-sm text-ink"
      }
    >
      {message.text}
    </p>
  );
}

function Editor({
  onSubmit,
  onCancel,
  pending,
  children,
  submitLabel,
}: {
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onCancel: () => void;
  pending: boolean;
  children: ReactNode;
  submitLabel?: string;
}) {
  const { t } = useI18n();
  return (
    <form onSubmit={onSubmit} className="space-y-3 py-2">
      {children}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={SMALL_BUTTON}>
          {pending
            ? t("admin.common.saving")
            : submitLabel ?? t("admin.common.saveChanges")}
        </button>
        <button type="button" disabled={pending} className={SMALL_BUTTON} onClick={onCancel}>
          {t("admin.common.discard")}
        </button>
      </div>
    </form>
  );
}

function Confirm({
  text,
  pending,
  label,
  onConfirm,
  onCancel,
}: {
  text: string;
  pending: boolean;
  label: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  return (
    <div role="alert" className="border-l-4 border-accent bg-accent-soft px-3 py-2">
      <p className="font-body text-body-sm text-ink">{text}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" disabled={pending} className={SMALL_DANGER} onClick={onConfirm}>
          {pending ? t("admin.common.deleting") : label}
        </button>
        <button type="button" disabled={pending} className={SMALL_BUTTON} onClick={onCancel}>
          {t("admin.common.no")}
        </button>
      </div>
    </div>
  );
}

function CatalogCard({
  testId,
  title,
  description,
  message,
  children,
}: {
  testId: string;
  title: string;
  description: string;
  message: Message;
  children: ReactNode;
}) {
  return (
    <section
      id={testId}
      data-testid={testId}
      className="border border-line-strong bg-raised p-5 md:p-6"
    >
      <h2 className="font-display text-headline-sm uppercase text-ink">{title}</h2>
      <p className="mt-1 font-body text-body-sm text-ink-muted">{description}</p>
      {message ? (
        <div className="mt-4">
          <FormMessage message={message} />
        </div>
      ) : null}
      {children}
    </section>
  );
}

function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse">{children}</table>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Seasons

export function SeasonCatalog({
  token,
  seasons,
  onChanged,
}: {
  token: string;
  seasons: LeagueSeason[];
  onChanged: () => Promise<void> | void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [name, setName] = useState("");
  const [year, setYear] = useState("");
  const [status, setStatus] = useState<"active" | "archived">("active");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const { t } = useI18n();

  function beginEdit(season: LeagueSeason) {
    setMessage(null);
    setConfirmingId(null);
    setEditingId(season.id);
    setName(season.name);
    setYear(String(season.year));
    setStatus(season.status);
    setStartsOn(season.startsOn ?? "");
    setEndsOn(season.endsOn ?? "");
  }

  async function handleSave(event: FormEvent<HTMLFormElement>, season: LeagueSeason) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const updated = await updateSeason(
        token,
        season.id,
        seasonUpdatePayload({ name, year, status, startsOn, endsOn }),
      );
      setEditingId(null);
      setMessage({ kind: "ok", text: t("admin.catalog.seasons.updated", { year: updated.year }) });
      await onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(season: LeagueSeason) {
    setPending(true);
    setMessage(null);
    try {
      await deleteSeason(token, season.id);
      setConfirmingId(null);
      setMessage({ kind: "ok", text: t("admin.catalog.seasons.deleted", { year: season.year }) });
      await onChanged();
    } catch (error) {
      setConfirmingId(null);
      setMessage({ kind: "error", text: deleteErrorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <CatalogCard
      testId="list-seasons"
      title={t("admin.catalog.seasons.title")}
      description={t("admin.catalog.seasons.description")}
      message={message}
    >
      {seasons.length === 0 ? (
        <p className="mt-4 font-body text-body-sm text-ink-muted">
          {t("admin.catalog.seasons.empty")}
        </p>
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th className={HEAD}>{t("admin.common.name")}</th>
              <th className={HEAD}>{t("admin.common.year")}</th>
              <th className={HEAD}>{t("admin.catalog.seasons.status")}</th>
              <th className={HEAD}>{t("admin.catalog.seasons.dates")}</th>
              <th className={HEAD}>{t("admin.common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {seasons.map((season) => (
              <Fragment key={season.id}>
                <tr>
                  <td className={CELL}>{season.name}</td>
                  <td className={CELL}>{season.year}</td>
                  <td className={CELL}>
                    {season.status === "active"
                      ? t("admin.season.status.active")
                      : t("admin.season.status.archived")}
                  </td>
                  <td className={CELL}>
                    {formatDate(season.startsOn)} — {formatDate(season.endsOn)}
                  </td>
                  <td className={`${CELL} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={SMALL_BUTTON}
                        onClick={() => beginEdit(season)}
                      >
                        {t("admin.common.edit")}
                      </button>
                      <button
                        type="button"
                        className={SMALL_DANGER}
                        onClick={() => {
                          setMessage(null);
                          setEditingId(null);
                          setConfirmingId(season.id);
                        }}
                      >
                        {t("admin.common.delete")}
                      </button>
                    </div>
                  </td>
                </tr>
                {editingId === season.id ? (
                  <tr>
                    <td colSpan={5} className="border-b border-line px-2 pb-3">
                      <Editor
                        pending={pending}
                        onCancel={() => setEditingId(null)}
                        onSubmit={(event) => handleSave(event, season)}
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Field label={t("admin.common.name")} htmlFor={`season-${season.id}-name`}>
                            <input
                              id={`season-${season.id}-name`}
                              required
                              maxLength={120}
                              value={name}
                              onChange={(event) => setName(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                          <Field label={t("admin.common.year")} htmlFor={`season-${season.id}-year`}>
                            <input
                              id={`season-${season.id}-year`}
                              type="number"
                              min={1900}
                              max={9999}
                              required
                              value={year}
                              onChange={(event) => setYear(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                          <Field label={t("admin.common.status")} htmlFor={`season-${season.id}-status`}>
                            <select
                              id={`season-${season.id}-status`}
                              value={status}
                              onChange={(event) =>
                                setStatus(event.target.value === "archived" ? "archived" : "active")
                              }
                              className={INPUT}
                            >
                              <option value="active">{t("admin.season.status.active")}</option>
                              <option value="archived">{t("admin.season.status.archived")}</option>
                            </select>
                          </Field>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <Field label={t("admin.catalog.seasons.start")} htmlFor={`season-${season.id}-start`}>
                              <input
                                id={`season-${season.id}-start`}
                                type="date"
                                value={startsOn}
                                onChange={(event) => setStartsOn(event.target.value)}
                                className={INPUT}
                              />
                            </Field>
                            <Field label={t("admin.catalog.seasons.end")} htmlFor={`season-${season.id}-end`}>
                              <input
                                id={`season-${season.id}-end`}
                                type="date"
                                value={endsOn}
                                onChange={(event) => setEndsOn(event.target.value)}
                                className={INPUT}
                              />
                            </Field>
                          </div>
                        </div>
                        <p className="font-body text-body-sm text-ink-muted">
                          {t("admin.catalog.seasons.activeNote")}
                        </p>
                      </Editor>
                    </td>
                  </tr>
                ) : null}
                {confirmingId === season.id ? (
                  <tr>
                    <td colSpan={5} className="border-b border-line px-2 pb-3">
                      <Confirm
                        text={t("admin.catalog.seasons.confirm", { name: season.name })}
                        pending={pending}
                        label={t("admin.catalog.seasons.confirmLabel")}
                        onConfirm={() => void handleDelete(season)}
                        onCancel={() => setConfirmingId(null)}
                      />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
          </tbody>
        </TableWrap>
      )}
    </CatalogCard>
  );
}

// ---------------------------------------------------------------------------
// Competitions

export function CompetitionCatalog({
  token,
  competitions,
  onChanged,
}: {
  token: string;
  competitions: LeagueCompetition[];
  onChanged: () => Promise<void> | void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"league" | "division">("league");
  const [parentId, setParentId] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const { t } = useI18n();

  function beginEdit(competition: LeagueCompetition) {
    setMessage(null);
    setConfirmingId(null);
    setEditingId(competition.id);
    setName(competition.name);
    setKind(competition.kind);
    setParentId(competition.parentId ?? "");
    setSortOrder(String(competition.sortOrder));
  }

  async function handleSave(
    event: FormEvent<HTMLFormElement>,
    competition: LeagueCompetition,
  ) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const updated = await updateCompetition(
        token,
        competition.id,
        competitionUpdatePayload({ name, kind, parentId, sortOrder }),
      );
      setEditingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.competitions.updated", { name: updated.name }),
      });
      await onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(competition: LeagueCompetition) {
    setPending(true);
    setMessage(null);
    try {
      await deleteCompetition(token, competition.id);
      setConfirmingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.competitions.deleted", { name: competition.name }),
      });
      await onChanged();
    } catch (error) {
      setConfirmingId(null);
      setMessage({ kind: "error", text: deleteErrorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  const nameById = new Map(competitions.map((row) => [row.id, row.name]));

  return (
    <CatalogCard
      testId="list-competitions"
      title={t("admin.catalog.competitions.title")}
      description={t("admin.catalog.competitions.description")}
      message={message}
    >
      {competitions.length === 0 ? (
        <p className="mt-4 font-body text-body-sm text-ink-muted">
          {t("admin.catalog.competitions.empty")}
        </p>
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th className={HEAD}>{t("admin.common.name")}</th>
              <th className={HEAD}>{t("admin.catalog.competitions.kind")}</th>
              <th className={HEAD}>{t("admin.catalog.competitions.parent")}</th>
              <th className={HEAD}>{t("admin.catalog.competitions.levelOrder")}</th>
              <th className={HEAD}>{t("admin.common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {competitions.map((competition) => (
              <Fragment key={competition.id}>
                <tr>
                  <td className={CELL}>{competition.name}</td>
                  <td className={CELL}>
                    {competition.kind === "division"
                      ? t("admin.competition.kind.division")
                      : t("admin.competition.kind.league")}
                  </td>
                  <td className={CELL}>
                    {competition.parentId ? (nameById.get(competition.parentId) ?? "—") : "—"}
                  </td>
                  <td className={CELL}>
                    {competition.level} / {competition.sortOrder}
                  </td>
                  <td className={`${CELL} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={SMALL_BUTTON}
                        onClick={() => beginEdit(competition)}
                      >
                        {t("admin.common.edit")}
                      </button>
                      <button
                        type="button"
                        className={SMALL_DANGER}
                        onClick={() => {
                          setMessage(null);
                          setEditingId(null);
                          setConfirmingId(competition.id);
                        }}
                      >
                        {t("admin.common.delete")}
                      </button>
                    </div>
                  </td>
                </tr>
                {editingId === competition.id ? (
                  <tr>
                    <td colSpan={5} className="border-b border-line px-2 pb-3">
                      <Editor
                        pending={pending}
                        onCancel={() => setEditingId(null)}
                        onSubmit={(event) => handleSave(event, competition)}
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Field label={t("admin.common.name")} htmlFor={`competition-${competition.id}-name`}>
                            <input
                              id={`competition-${competition.id}-name`}
                              required
                              maxLength={120}
                              value={name}
                              onChange={(event) => setName(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                          <Field label={t("admin.catalog.competitions.kind")} htmlFor={`competition-${competition.id}-kind`}>
                            <select
                              id={`competition-${competition.id}-kind`}
                              value={kind}
                              onChange={(event) =>
                                setKind(event.target.value === "division" ? "division" : "league")
                              }
                              className={INPUT}
                            >
                              <option value="league">{t("admin.competition.kind.league")}</option>
                              <option value="division">{t("admin.competition.kind.division")}</option>
                            </select>
                          </Field>
                          <Field
                            label={t("admin.catalog.competitions.parentField")}
                            htmlFor={`competition-${competition.id}-parent`}
                          >
                            <select
                              id={`competition-${competition.id}-parent`}
                              value={parentId}
                              onChange={(event) => setParentId(event.target.value)}
                              className={INPUT}
                            >
                              <option value="">{t("admin.common.noParent")}</option>
                              {competitions
                                .filter((row) => row.id !== competition.id)
                                .map((row) => (
                                  <option key={row.id} value={row.id}>
                                    {row.name}
                                  </option>
                                ))}
                            </select>
                          </Field>
                          <Field label={t("admin.catalog.competitions.order")} htmlFor={`competition-${competition.id}-sort`}>
                            <input
                              id={`competition-${competition.id}-sort`}
                              type="number"
                              min={-10000}
                              max={10000}
                              required
                              value={sortOrder}
                              onChange={(event) => setSortOrder(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                        </div>
                        <p className="font-body text-body-sm text-ink-muted">
                          {t("admin.catalog.competitions.levelNote", { level: competition.level })}
                        </p>
                      </Editor>
                    </td>
                  </tr>
                ) : null}
                {confirmingId === competition.id ? (
                  <tr>
                    <td colSpan={5} className="border-b border-line px-2 pb-3">
                      <Confirm
                        text={t("admin.catalog.competitions.confirm", { name: competition.name })}
                        pending={pending}
                        label={t("admin.catalog.competitions.confirmLabel")}
                        onConfirm={() => void handleDelete(competition)}
                        onCancel={() => setConfirmingId(null)}
                      />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
          </tbody>
        </TableWrap>
      )}
    </CatalogCard>
  );
}

// ---------------------------------------------------------------------------
// Teams

export function TeamCatalog({
  token,
  teams,
  onChanged,
}: {
  token: string;
  teams: AdminTeam[];
  onChanged: () => Promise<void> | void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [abbreviation, setAbbreviation] = useState("");
  const { t } = useI18n();

  function beginEdit(team: AdminTeam) {
    setMessage(null);
    setConfirmingId(null);
    setEditingId(team.id);
    setName(team.name);
    setSlug(team.slug);
    setAbbreviation(team.abbreviation ?? "");
  }

  async function handleSave(event: FormEvent<HTMLFormElement>, team: AdminTeam) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const updated = await updateTeam(
        token,
        team.id,
        teamUpdatePayload({ name, slug, abbreviation }),
      );
      setEditingId(null);
      setMessage({ kind: "ok", text: t("admin.catalog.teams.updated", { name: updated.name }) });
      await onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(team: AdminTeam) {
    setPending(true);
    setMessage(null);
    try {
      await deleteTeam(token, team.id);
      setConfirmingId(null);
      setMessage({ kind: "ok", text: t("admin.catalog.teams.deleted", { name: team.name }) });
      await onChanged();
    } catch (error) {
      setConfirmingId(null);
      setMessage({ kind: "error", text: deleteErrorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <CatalogCard
      testId="list-teams"
      title={t("admin.catalog.teams.title")}
      description={t("admin.catalog.teams.description")}
      message={message}
    >
      {teams.length === 0 ? (
        <p className="mt-4 font-body text-body-sm text-ink-muted">
          {t("admin.catalog.teams.empty")}
        </p>
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th className={HEAD}>{t("admin.common.name")}</th>
              <th className={HEAD}>{t("admin.catalog.teams.slug")}</th>
              <th className={HEAD}>{t("admin.catalog.teams.abbreviation")}</th>
              <th className={HEAD}>{t("admin.common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((team) => (
              <Fragment key={team.id}>
                <tr>
                  <td className={CELL}>{team.name}</td>
                  <td className={CELL}>{team.slug}</td>
                  <td className={CELL}>{team.abbreviation ?? "—"}</td>
                  <td className={`${CELL} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={SMALL_BUTTON}
                        onClick={() => beginEdit(team)}
                      >
                        {t("admin.common.edit")}
                      </button>
                      <button
                        type="button"
                        className={SMALL_DANGER}
                        onClick={() => {
                          setMessage(null);
                          setEditingId(null);
                          setConfirmingId(team.id);
                        }}
                      >
                        {t("admin.common.delete")}
                      </button>
                    </div>
                  </td>
                </tr>
                {editingId === team.id ? (
                  <tr>
                    <td colSpan={4} className="border-b border-line px-2 pb-3">
                      <Editor
                        pending={pending}
                        onCancel={() => setEditingId(null)}
                        onSubmit={(event) => handleSave(event, team)}
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <Field label={t("admin.common.name")} htmlFor={`team-${team.id}-name`}>
                            <input
                              id={`team-${team.id}-name`}
                              required
                              maxLength={120}
                              value={name}
                              onChange={(event) => setName(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                          <Field label={t("admin.catalog.teams.slug")} htmlFor={`team-${team.id}-slug`}>
                            <input
                              id={`team-${team.id}-slug`}
                              required
                              maxLength={80}
                              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                              value={slug}
                              onChange={(event) => setSlug(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                          <Field label={t("admin.catalog.teams.abbreviation")} htmlFor={`team-${team.id}-abbreviation`}>
                            <input
                              id={`team-${team.id}-abbreviation`}
                              maxLength={16}
                              value={abbreviation}
                              onChange={(event) => setAbbreviation(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                        </div>
                      </Editor>
                    </td>
                  </tr>
                ) : null}
                {confirmingId === team.id ? (
                  <tr>
                    <td colSpan={4} className="border-b border-line px-2 pb-3">
                      <Confirm
                        text={t("admin.catalog.teams.confirm", { name: team.name })}
                        pending={pending}
                        label={t("admin.catalog.teams.confirmLabel")}
                        onConfirm={() => void handleDelete(team)}
                        onCancel={() => setConfirmingId(null)}
                      />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
          </tbody>
        </TableWrap>
      )}
    </CatalogCard>
  );
}

// ---------------------------------------------------------------------------
// Team seasons

export function TeamSeasonCatalog({
  token,
  teamSeasons,
  competitions,
  onChanged,
}: {
  token: string;
  teamSeasons: LeagueTeamSeason[];
  competitions: LeagueCompetition[];
  onChanged: () => Promise<void> | void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [name, setName] = useState("");
  const [abbreviation, setAbbreviation] = useState("");
  const [competitionId, setCompetitionId] = useState("");
  const { t } = useI18n();

  function beginEdit(teamSeason: LeagueTeamSeason) {
    setMessage(null);
    setConfirmingId(null);
    setEditingId(teamSeason.id);
    setName(teamSeason.name);
    setAbbreviation(teamSeason.abbreviation ?? "");
    setCompetitionId(teamSeason.competitionId ?? "");
  }

  async function handleSave(
    event: FormEvent<HTMLFormElement>,
    teamSeason: LeagueTeamSeason,
  ) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const updated = await updateTeamSeason(
        token,
        teamSeason.id,
        teamSeasonUpdatePayload({ name, abbreviation, competitionId }),
      );
      setEditingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.enrollments.updated", { name: updated.name }),
      });
      await onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(teamSeason: LeagueTeamSeason) {
    setPending(true);
    setMessage(null);
    try {
      await deleteTeamSeason(token, teamSeason.id);
      setConfirmingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.enrollments.deleted", { name: teamSeason.name }),
      });
      await onChanged();
    } catch (error) {
      setConfirmingId(null);
      setMessage({ kind: "error", text: deleteErrorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <CatalogCard
      testId="list-team-seasons"
      title={t("admin.catalog.enrollments.title")}
      description={t("admin.catalog.enrollments.description")}
      message={message}
    >
      {teamSeasons.length === 0 ? (
        <p className="mt-4 font-body text-body-sm text-ink-muted">
          {t("admin.catalog.enrollments.empty")}
        </p>
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th className={HEAD}>{t("admin.common.name")}</th>
              <th className={HEAD}>{t("admin.catalog.enrollments.team")}</th>
              <th className={HEAD}>{t("admin.catalog.enrollments.competition")}</th>
              <th className={HEAD}>{t("admin.catalog.enrollments.abbreviation")}</th>
              <th className={HEAD}>{t("admin.common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {teamSeasons.map((teamSeason) => (
              <Fragment key={teamSeason.id}>
                <tr>
                  <td className={CELL}>{teamSeason.name}</td>
                  <td className={CELL}>{teamSeason.teamName}</td>
                  <td className={CELL}>{teamSeason.competitionName ?? "—"}</td>
                  <td className={CELL}>{teamSeason.abbreviation ?? "—"}</td>
                  <td className={`${CELL} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={SMALL_BUTTON}
                        onClick={() => beginEdit(teamSeason)}
                      >
                        {t("admin.common.edit")}
                      </button>
                      <button
                        type="button"
                        className={SMALL_DANGER}
                        onClick={() => {
                          setMessage(null);
                          setEditingId(null);
                          setConfirmingId(teamSeason.id);
                        }}
                      >
                        {t("admin.common.delete")}
                      </button>
                    </div>
                  </td>
                </tr>
                {editingId === teamSeason.id ? (
                  <tr>
                    <td colSpan={5} className="border-b border-line px-2 pb-3">
                      <Editor
                        pending={pending}
                        onCancel={() => setEditingId(null)}
                        onSubmit={(event) => handleSave(event, teamSeason)}
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <Field label={t("admin.common.name")} htmlFor={`team-season-${teamSeason.id}-name`}>
                            <input
                              id={`team-season-${teamSeason.id}-name`}
                              required
                              maxLength={120}
                              value={name}
                              onChange={(event) => setName(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                          <Field
                            label={t("admin.catalog.enrollments.abbreviation")}
                            htmlFor={`team-season-${teamSeason.id}-abbreviation`}
                          >
                            <input
                              id={`team-season-${teamSeason.id}-abbreviation`}
                              maxLength={16}
                              value={abbreviation}
                              onChange={(event) => setAbbreviation(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                          <Field
                            label={t("admin.catalog.enrollments.competition")}
                            htmlFor={`team-season-${teamSeason.id}-competition`}
                          >
                            <select
                              id={`team-season-${teamSeason.id}-competition`}
                              value={competitionId}
                              onChange={(event) => setCompetitionId(event.target.value)}
                              className={INPUT}
                            >
                              <option value="">{t("admin.common.select")}</option>
                              {competitions.map((competition) => (
                                <option key={competition.id} value={competition.id}>
                                  {competition.name}
                                </option>
                              ))}
                            </select>
                          </Field>
                        </div>
                        <p className="font-body text-body-sm text-ink-muted">
                          {t("admin.catalog.enrollments.moveNote")}
                        </p>
                      </Editor>
                    </td>
                  </tr>
                ) : null}
                {confirmingId === teamSeason.id ? (
                  <tr>
                    <td colSpan={5} className="border-b border-line px-2 pb-3">
                      <Confirm
                        text={t("admin.catalog.enrollments.confirm", { name: teamSeason.name })}
                        pending={pending}
                        label={t("admin.catalog.enrollments.confirmLabel")}
                        onConfirm={() => void handleDelete(teamSeason)}
                        onCancel={() => setConfirmingId(null)}
                      />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
          </tbody>
        </TableWrap>
      )}
    </CatalogCard>
  );
}

// ---------------------------------------------------------------------------
// Players

export function PlayerCatalog({
  token,
  players,
  onChanged,
}: {
  token: string;
  players: AdminPlayer[];
  onChanged: () => Promise<void> | void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [force, setForce] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [consentForId, setConsentForId] = useState<string | null>(null);
  const [erasingId, setErasingId] = useState<string | null>(null);
  const [guardianName, setGuardianName] = useState("");
  const [relationship, setRelationship] = useState("");
  const { t } = useI18n();

  function beginEdit(player: AdminPlayer) {
    setMessage(null);
    setConfirmingId(null);
    setConsentForId(null);
    setErasingId(null);
    setEditingId(player.id);
    setFirstName(player.firstName);
    setLastName(player.lastName);
  }

  function beginConsent(player: AdminPlayer) {
    setMessage(null);
    setEditingId(null);
    setConfirmingId(null);
    setErasingId(null);
    setConsentForId(player.id);
    setGuardianName("");
    setRelationship("");
  }

  async function handleGrantConsent(
    event: FormEvent<HTMLFormElement>,
    player: AdminPlayer,
  ) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      await grantNameConsent(token, player.id, {
        guardianName: guardianName.trim(),
        relationship: relationship.trim() || null,
      });
      setConsentForId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.players.consentGranted", {
          name: `${player.firstName} ${player.lastName}`,
        }),
      });
      await onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleRevokeConsent(player: AdminPlayer) {
    setPending(true);
    setMessage(null);
    setErasingId(null);
    try {
      await revokeNameConsent(token, player.id);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.players.consentRevoked", {
          name: `${player.firstName} ${player.lastName}`,
        }),
      });
      await onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  function beginGuardianErase(player: AdminPlayer) {
    setMessage(null);
    setEditingId(null);
    setConsentForId(null);
    setConfirmingId(null);
    setErasingId(player.id);
  }

  async function handleGuardianErase(player: AdminPlayer) {
    setPending(true);
    setMessage(null);
    try {
      await eraseGuardianData(token, player.id);
      setErasingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.players.guardianErase.success"),
      });
      await onChanged();
    } catch (error) {
      setMessage({
        kind: "error",
        text:
          error instanceof AdminApiError
            ? guardianEraseErrorMessage(error, t)
            : t("admin.catalog.players.guardianErase.errorGeneric"),
      });
    } finally {
      setPending(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>, player: AdminPlayer) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const updated = await updatePlayer(
        token,
        player.id,
        playerUpdatePayload({ firstName, lastName }),
      );
      setEditingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.players.updated", {
          name: `${updated.firstName} ${updated.lastName}`,
        }),
      });
      await onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(player: AdminPlayer) {
    setPending(true);
    setMessage(null);
    try {
      const result = await deletePlayer(token, player.id, force);
      setConfirmingId(null);
      setForce(false);
      setMessage({
        kind: "ok",
        text:
          result.rosterEntriesDeleted > 0
            ? t(
                result.rosterEntriesDeleted === 1
                  ? "admin.catalog.players.deletedWithRoster.one"
                  : "admin.catalog.players.deletedWithRoster.other",
                {
                  name: `${player.firstName} ${player.lastName}`,
                  count: result.rosterEntriesDeleted,
                },
              )
            : t("admin.catalog.players.deleted", {
                name: `${player.firstName} ${player.lastName}`,
              }),
      });
      await onChanged();
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 409 && playerDeleteNeedsForce(error.detail)) {
        setForce(true);
        setMessage({
          kind: "error",
          text: t("admin.catalog.players.forceWarning"),
        });
      } else {
        setConfirmingId(null);
        setForce(false);
        setMessage({ kind: "error", text: deleteErrorText(error, t) });
      }
    } finally {
      setPending(false);
    }
  }

  function beginDelete(player: AdminPlayer) {
    setMessage(null);
    setEditingId(null);
    setForce(false);
    setConfirmingId(player.id);
  }

  const confirmingPlayer = players.find((player) => player.id === confirmingId) ?? null;

  return (
    <CatalogCard
      testId="list-players"
      title={t("admin.catalog.players.title")}
      description={t("admin.catalog.players.description")}
      message={message}
    >
      <p className="mt-4 border-l-4 border-accent bg-surface-low p-3 font-body text-body-sm text-ink">
        {t("admin.catalog.players.consentDisclaimer")}
      </p>
      {players.length === 0 ? (
        <p className="mt-4 font-body text-body-sm text-ink-muted">
          {t("admin.catalog.players.empty")}
        </p>
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th className={HEAD}>{t("admin.catalog.players.firstName")}</th>
              <th className={HEAD}>{t("admin.catalog.players.lastName")}</th>
              <th className={HEAD}>{t("admin.catalog.players.publicName")}</th>
              <th className={HEAD}>{t("admin.common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {players.map((player) => (
              <Fragment key={player.id}>
                <tr>
                  <td className={CELL}>{player.firstName}</td>
                  <td className={CELL}>{player.lastName}</td>
                  <td className={CELL}>
                    {player.namePublic ? t("admin.common.yes") : t("admin.common.no")}
                  </td>
                  <td className={`${CELL} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={SMALL_BUTTON}
                        onClick={() => beginEdit(player)}
                      >
                        {t("admin.common.edit")}
                      </button>
                      {player.namePublic ? (
                        <button
                          type="button"
                          className={SMALL_BUTTON}
                          disabled={pending}
                          onClick={() => void handleRevokeConsent(player)}
                        >
                          {t("admin.catalog.players.hideName")}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={SMALL_BUTTON}
                          onClick={() => beginConsent(player)}
                        >
                          {t("admin.catalog.players.authorizeName")}
                        </button>
                      )}
                      {!player.namePublic ? (
                        <button
                          type="button"
                          className={SMALL_BUTTON}
                          disabled={pending}
                          onClick={() => beginGuardianErase(player)}
                        >
                          {t("admin.catalog.players.guardianErase.action")}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className={SMALL_DANGER}
                        onClick={() => beginDelete(player)}
                      >
                        {t("admin.common.delete")}
                      </button>
                    </div>
                  </td>
                </tr>
                {editingId === player.id ? (
                  <tr>
                    <td colSpan={4} className="border-b border-line px-2 pb-3">
                      <Editor
                        pending={pending}
                        onCancel={() => setEditingId(null)}
                        onSubmit={(event) => handleSave(event, player)}
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Field label={t("admin.catalog.players.firstName")} htmlFor={`player-${player.id}-first`}>
                            <input
                              id={`player-${player.id}-first`}
                              required
                              maxLength={120}
                              value={firstName}
                              onChange={(event) => setFirstName(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                          <Field label={t("admin.catalog.players.lastName")} htmlFor={`player-${player.id}-last`}>
                            <input
                              id={`player-${player.id}-last`}
                              required
                              maxLength={120}
                              value={lastName}
                              onChange={(event) => setLastName(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                        </div>
                      </Editor>
                    </td>
                  </tr>
                ) : null}
                {erasingId === player.id ? (
                  <tr>
                    <td colSpan={4} className="border-b border-line px-2 pb-3">
                      <Confirm
                        pending={pending}
                        text={t("admin.catalog.players.guardianErase.confirmBody", {
                          name: `${player.firstName} ${player.lastName}`,
                        })}
                        label={t("admin.catalog.players.guardianErase.confirm")}
                        onConfirm={() => void handleGuardianErase(player)}
                        onCancel={() => setErasingId(null)}
                      />
                    </td>
                  </tr>
                ) : null}
                {consentForId === player.id ? (
                  <tr>
                    <td colSpan={4} className="border-b border-line px-2 pb-3">
                      <Editor
                        pending={pending}
                        onCancel={() => setConsentForId(null)}
                        onSubmit={(event) => handleGrantConsent(event, player)}
                      >
                        <p className="mb-3 font-body text-body-sm text-ink-muted">
                          {t("admin.catalog.players.consentIntro", {
                            name: `${player.firstName} ${player.lastName}`,
                          })}
                        </p>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Field
                            label={t("admin.catalog.players.guardian")}
                            htmlFor={`player-${player.id}-guardian`}
                          >
                            <input
                              id={`player-${player.id}-guardian`}
                              required
                              maxLength={120}
                              value={guardianName}
                              onChange={(event) => setGuardianName(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                          <Field
                            label={t("admin.catalog.players.relationship")}
                            htmlFor={`player-${player.id}-relationship`}
                          >
                            <input
                              id={`player-${player.id}-relationship`}
                              maxLength={60}
                              value={relationship}
                              onChange={(event) => setRelationship(event.target.value)}
                              className={INPUT}
                            />
                          </Field>
                        </div>
                      </Editor>
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
            {confirmingPlayer ? (
              <tr>
                <td colSpan={4} className="border-b border-line px-2 pb-3">
                  <Confirm
                    text={
                      force
                        ? t("admin.catalog.players.confirmForce", {
                            name: `${confirmingPlayer.firstName} ${confirmingPlayer.lastName}`,
                          })
                        : t("admin.catalog.players.confirm", {
                            name: `${confirmingPlayer.firstName} ${confirmingPlayer.lastName}`,
                          })
                    }
                    pending={pending}
                    label={
                      force
                        ? t("admin.catalog.players.confirmForceLabel")
                        : t("admin.catalog.players.confirmLabel")
                    }
                    onConfirm={() => void handleDelete(confirmingPlayer)}
                    onCancel={() => {
                      setConfirmingId(null);
                      setForce(false);
                    }}
                  />
                </td>
              </tr>
            ) : null}
          </tbody>
        </TableWrap>
      )}
    </CatalogCard>
  );
}

// ---------------------------------------------------------------------------
// Rosters

function rosterImportErrorText(error: unknown, t: Translate): string {
  if (error instanceof AdminApiError) {
    return rosterImportErrorMessage(error.status, error.detail, t);
  }
  return t("admin.error.unexpected");
}

function RosterCsvImport({
  token,
  teamSeason,
  onImported,
}: {
  token: string;
  teamSeason: LeagueTeamSeason;
  onImported: () => Promise<void> | void;
}) {
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<RosterCsvParseResult | null>(null);
  const [preview, setPreview] = useState<RosterImportResult | null>(null);
  const [applied, setApplied] = useState<RosterImportResult | null>(null);
  const [pending, setPending] = useState<"preview" | "apply" | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const { t } = useI18n();

  function resetDerived() {
    setParsed(null);
    setPreview(null);
    setApplied(null);
    setMessage(null);
  }

  async function handlePreview() {
    const result = parseRosterCsv(text, t);
    setParsed(result);
    setPreview(null);
    setApplied(null);
    setMessage(null);

    if (result.rows.length === 0) {
      setMessage({
        kind: "error",
        text: t("admin.csv.empty"),
      });
      return;
    }
    if (result.errors.length > 0) {
      setMessage({
        kind: "error",
        text: t(
          result.errors.length === 1 ? "admin.csv.fixRows.one" : "admin.csv.fixRows.other",
          { count: result.errors.length },
        ),
      });
      return;
    }

    setPending("preview");
    try {
      const next = await importRoster(token, teamSeason.id, rosterCsvPayload(result.rows), true);
      setPreview(next);
      setMessage({
        kind: "ok",
        text: t("admin.csv.previewResult", {
          players: t(
            next.created.players === 1 ? "admin.csv.players.one" : "admin.csv.players.other",
            { count: next.created.players },
          ),
          entries: t(
            next.created.rosterEntries === 1
              ? "admin.csv.entries.one"
              : "admin.csv.entries.other",
            { count: next.created.rosterEntries },
          ),
          updates: t(
            next.updated.rosterEntries === 1
              ? "admin.csv.updates.one"
              : "admin.csv.updates.other",
            { count: next.updated.rosterEntries },
          ),
        }),
      });
    } catch (error) {
      setMessage({ kind: "error", text: rosterImportErrorText(error, t) });
    } finally {
      setPending(null);
    }
  }

  async function handleApply() {
    if (!parsed || parsed.rows.length === 0 || parsed.errors.length > 0) return;
    setPending("apply");
    setMessage(null);
    try {
      const result = await importRoster(
        token,
        teamSeason.id,
        rosterCsvPayload(parsed.rows),
        false,
      );
      setPreview(result);
      setApplied(result);
      setMessage({
        kind: "ok",
        text: t("admin.csv.imported", {
          players: t(
            result.created.players === 1 ? "admin.csv.players.one" : "admin.csv.players.other",
            { count: result.created.players },
          ),
          entries: t(
            result.created.rosterEntries === 1
              ? "admin.csv.entries.one"
              : "admin.csv.entries.other",
            { count: result.created.rosterEntries },
          ),
          updates: t(
            result.updated.rosterEntries === 1
              ? "admin.csv.updates.one"
              : "admin.csv.updates.other",
            { count: result.updated.rosterEntries },
          ),
        }),
      });
      await onImported();
    } catch (error) {
      setMessage({ kind: "error", text: rosterImportErrorText(error, t) });
    } finally {
      setPending(null);
    }
  }

  const canApply =
    parsed !== null &&
    parsed.rows.length > 0 &&
    parsed.errors.length === 0 &&
    applied === null &&
    pending === null;

  return (
    <details className="mt-3 border border-line">
      <summary className="cursor-pointer px-3 py-2 font-label-caps text-label-caps uppercase text-ink transition-colors hover:text-accent">
        {t("admin.csv.summary")}
      </summary>
      <div className="border-t border-line px-3 py-3">
        <p className="font-body text-body-sm text-ink-muted">
          {t("admin.csv.instructionsBefore")}{" "}
          <span className="font-semibold text-ink">
            {t("admin.csv.instructionsColumns")}
          </span>
          . {t("admin.csv.instructionsAfter")}
        </p>
        <textarea
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            resetDerived();
          }}
          rows={5}
          placeholder={"Ana,García,12,SS\nLuis,Pérez,,CF"}
          className="mt-2 min-h-32 w-full border border-line-strong bg-raised px-2 py-2 font-body text-body-sm text-ink outline-none transition-colors focus:border-band"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handlePreview()}
            disabled={text.trim().length === 0 || pending !== null}
            className={SMALL_BUTTON}
          >
            {pending === "preview" ? t("admin.csv.previewing") : t("admin.csv.preview")}
          </button>
          <button
            type="button"
            onClick={() => void handleApply()}
            disabled={!canApply}
            className={SMALL_BUTTON}
          >
            {pending === "apply" ? t("admin.csv.applying") : t("admin.csv.apply")}
          </button>
        </div>
        {message ? (
          <div className="mt-3">
            <FormMessage message={message} />
          </div>
        ) : null}
        {parsed && parsed.errors.length > 0 ? (
          <ul className="mt-3 list-disc border-l-4 border-accent bg-accent-soft px-6 py-2 font-body text-body-sm text-ink">
            {parsed.errors.map((error) => (
              <li key={`${error.line}-${error.message}`}>
                {t("admin.csv.line", { line: error.line, message: error.message })}
              </li>
            ))}
          </ul>
        ) : null}
        {parsed && parsed.rows.length > 0 ? (
          <TableWrap>
            <thead>
              <tr>
                <th className={HEAD}>{t("admin.csv.table.row")}</th>
                <th className={HEAD}>{t("admin.csv.table.name")}</th>
                <th className={HEAD}>{t("admin.csv.table.jersey")}</th>
                <th className={HEAD}>{t("admin.csv.table.position")}</th>
                <th className={HEAD}>{t("admin.csv.table.action")}</th>
              </tr>
            </thead>
            <tbody>
              {parsed.rows.map((row, index) => {
                const resultRow = preview?.rows[index];
                return (
                  <tr key={`${row.firstName}-${row.lastName}-${index}`}>
                    <td className={CELL}>{index + 1}</td>
                    <td className={CELL}>
                      {row.firstName} {row.lastName}
                    </td>
                    <td className={CELL}>{row.jersey || "—"}</td>
                    <td className={CELL}>{row.primaryPosition || "—"}</td>
                    <td className={CELL}>
                      {resultRow
                        ? rosterActionLabel(resultRow.action, t)
                        : t("admin.csv.pending")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        ) : null}
      </div>
    </details>
  );
}

export function RosterCatalog({
  token,
  teamSeasons,
  rosters,
  identified,
  onChanged,
}: {
  token: string;
  teamSeasons: LeagueTeamSeason[];
  rosters: Record<string, LeagueRosterEntry[]>;
  identified: Record<string, boolean>;
  onChanged: () => Promise<void> | void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [jersey, setJersey] = useState("");
  const [primaryPosition, setPrimaryPosition] = useState("");
  const [eligibilityStart, setEligibilityStart] = useState("");
  const [eligibilityEnd, setEligibilityEnd] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const { t } = useI18n();

  function beginEdit(entry: LeagueRosterEntry) {
    setMessage(null);
    setConfirmingId(null);
    setEditingId(entry.id);
    setJersey(entry.jersey ?? "");
    setPrimaryPosition(entry.primaryPosition ?? "");
    setEligibilityStart(entry.eligibilityStart ?? "");
    setEligibilityEnd(entry.eligibilityEnd ?? "");
    setStatus(entry.status);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>, entry: LeagueRosterEntry) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      await updateRosterEntry(
        token,
        entry.id,
        rosterUpdatePayload({
          jersey,
          primaryPosition,
          eligibilityStart,
          eligibilityEnd,
          status,
        }),
      );
      setEditingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.roster.updated", {
          name: visibleRosterName(entry),
        }),
      });
      await onChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(entry: LeagueRosterEntry) {
    setPending(true);
    setMessage(null);
    try {
      await deleteRosterEntry(token, entry.id);
      setConfirmingId(null);
      setMessage({
        kind: "ok",
        text: t("admin.catalog.roster.deleted", {
          name: visibleRosterName(entry),
        }),
      });
      await onChanged();
    } catch (error) {
      setConfirmingId(null);
      setMessage({ kind: "error", text: deleteErrorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <CatalogCard
      testId="list-roster"
      title={t("admin.catalog.roster.title")}
      description={t("admin.catalog.roster.description")}
      message={message}
    >
      {teamSeasons.length === 0 ? (
        <p className="mt-4 font-body text-body-sm text-ink-muted">
          {t("admin.catalog.roster.empty")}
        </p>
      ) : (
        <div className="mt-4 space-y-6">
          {teamSeasons.map((teamSeason) => {
            const entries = rosters[teamSeason.id] ?? [];
            const namesHidden = identified[teamSeason.id] === false;
            return (
              <div key={teamSeason.id} className="border-t border-line pt-4 first:border-t-0 first:pt-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-title-lg uppercase text-ink">
                    {teamSeason.name}
                  </h3>
                  <span className="font-label-caps text-label-caps uppercase text-ink-muted">
                    {t(
                      entries.length === 1
                        ? "admin.catalog.roster.playerCount.one"
                        : "admin.catalog.roster.playerCount.other",
                      { count: entries.length },
                    )}
                  </span>
                </div>
                <RosterCsvImport
                  token={token}
                  teamSeason={teamSeason}
                  onImported={onChanged}
                />
                {namesHidden ? (
                  <p className="mt-2 border-l-4 border-line bg-surface-low px-3 py-2 font-body text-body-sm text-ink-muted">
                    {t("admin.catalog.roster.identifiedHidden")}
                  </p>
                ) : null}
                {entries.length === 0 ? (
                  <p className="mt-2 font-body text-body-sm text-ink-muted">
                    {t("admin.catalog.roster.emptyTeam")}
                  </p>
                ) : (
                  <TableWrap>
                    <thead>
                      <tr>
                        <th className={HEAD}>{t("admin.catalog.roster.player")}</th>
                        <th className={HEAD}>{t("admin.catalog.roster.jersey")}</th>
                        <th className={HEAD}>{t("admin.catalog.roster.position")}</th>
                        <th className={HEAD}>{t("admin.catalog.roster.eligibility")}</th>
                        <th className={HEAD}>{t("admin.catalog.roster.status")}</th>
                        <th className={HEAD}>{t("admin.common.actions")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((entry) => (
                        <Fragment key={entry.id}>
                          <tr>
                            <td className={CELL}>
                              {visibleRosterName(entry)}
                            </td>
                            <td className={CELL}>{entry.jersey ?? "—"}</td>
                            <td className={CELL}>{entry.primaryPosition ?? "—"}</td>
                            <td className={CELL}>
                              {formatDate(entry.eligibilityStart)} —{" "}
                              {formatDate(entry.eligibilityEnd)}
                            </td>
                            <td className={CELL}>
                              {entry.status === "active"
                                ? t("admin.roster.status.active")
                                : t("admin.roster.status.inactive")}
                            </td>
                            <td className={`${CELL} whitespace-nowrap`}>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  className={SMALL_BUTTON}
                                  onClick={() => beginEdit(entry)}
                                >
                                  {t("admin.common.edit")}
                                </button>
                                <button
                                  type="button"
                                  className={SMALL_DANGER}
                                  onClick={() => {
                                    setMessage(null);
                                    setEditingId(null);
                                    setConfirmingId(entry.id);
                                  }}
                                >
                                  {t("admin.catalog.roster.remove")}
                                </button>
                              </div>
                            </td>
                          </tr>
                          {editingId === entry.id ? (
                            <tr>
                              <td colSpan={6} className="border-b border-line px-2 pb-3">
                                <Editor
                                  pending={pending}
                                  onCancel={() => setEditingId(null)}
                                  onSubmit={(event) => handleSave(event, entry)}
                                >
                                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <Field label={t("admin.catalog.roster.jersey")} htmlFor={`roster-${entry.id}-jersey`}>
                                      <input
                                        id={`roster-${entry.id}-jersey`}
                                        maxLength={8}
                                        value={jersey}
                                        onChange={(event) => setJersey(event.target.value)}
                                        className={INPUT}
                                      />
                                    </Field>
                                    <Field
                                      label={t("admin.catalog.roster.position")}
                                      htmlFor={`roster-${entry.id}-position`}
                                    >
                                      <input
                                        id={`roster-${entry.id}-position`}
                                        maxLength={16}
                                        value={primaryPosition}
                                        onChange={(event) =>
                                          setPrimaryPosition(event.target.value)
                                        }
                                        className={INPUT}
                                      />
                                    </Field>
                                    <Field label={t("admin.catalog.roster.updatedLabel")} htmlFor={`roster-${entry.id}-status`}>
                                      <select
                                        id={`roster-${entry.id}-status`}
                                        value={status}
                                        onChange={(event) =>
                                          setStatus(
                                            event.target.value === "inactive"
                                              ? "inactive"
                                              : "active",
                                          )
                                        }
                                        className={INPUT}
                                      >
                                        <option value="active">
                                          {t("admin.roster.status.active")}
                                        </option>
                                        <option value="inactive">
                                          {t("admin.roster.status.inactive")}
                                        </option>
                                      </select>
                                    </Field>
                                    <Field
                                      label={t("admin.catalog.roster.eligibleFrom")}
                                      htmlFor={`roster-${entry.id}-start`}
                                    >
                                      <input
                                        id={`roster-${entry.id}-start`}
                                        type="date"
                                        value={eligibilityStart}
                                        onChange={(event) =>
                                          setEligibilityStart(event.target.value)
                                        }
                                        className={INPUT}
                                      />
                                    </Field>
                                    <Field
                                      label={t("admin.catalog.roster.eligibleUntil")}
                                      htmlFor={`roster-${entry.id}-end`}
                                    >
                                      <input
                                        id={`roster-${entry.id}-end`}
                                        type="date"
                                        value={eligibilityEnd}
                                        onChange={(event) =>
                                          setEligibilityEnd(event.target.value)
                                        }
                                        className={INPUT}
                                      />
                                    </Field>
                                  </div>
                                </Editor>
                              </td>
                            </tr>
                          ) : null}
                          {confirmingId === entry.id ? (
                            <tr>
                              <td colSpan={6} className="border-b border-line px-2 pb-3">
                                <Confirm
                                  text={t("admin.catalog.roster.confirm", {
                                    name: `${entry.firstName} ${entry.lastName}`,
                                    team: teamSeason.name,
                                  })}
                                  pending={pending}
                                  label={t("admin.catalog.roster.confirmLabel")}
                                  onConfirm={() => void handleDelete(entry)}
                                  onCancel={() => setConfirmingId(null)}
                                />
                              </td>
                            </tr>
                          ) : null}
                        </Fragment>
                      ))}
                    </tbody>
                  </TableWrap>
                )}
              </div>
            );
          })}
        </div>
      )}
    </CatalogCard>
  );
}
