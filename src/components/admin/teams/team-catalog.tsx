"use client";

import { Fragment, useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { teamUpdatePayload, type AdminTeam } from "@/lib/admin";
import { deleteTeam, updateTeam } from "@/lib/admin-api";
import {
  CatalogCard,
  CompactField,
  Confirm,
  Editor,
  TableWrap,
  type Message,
} from "../shared/primitives";
import { deleteErrorText, errorText } from "../shared/catalog-errors";
import {
  CATALOG_CELL as CELL,
  CATALOG_HEAD as HEAD,
  CATALOG_INPUT as INPUT,
  SMALL_BUTTON,
  SMALL_DANGER,
} from "../shared/styles";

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
                          <CompactField
                            label={t("admin.common.name")}
                            htmlFor={`team-${team.id}-name`}
                          >
                            <input
                              id={`team-${team.id}-name`}
                              required
                              maxLength={120}
                              value={name}
                              onChange={(event) => setName(event.target.value)}
                              className={INPUT}
                            />
                          </CompactField>
                          <CompactField
                            label={t("admin.catalog.teams.slug")}
                            htmlFor={`team-${team.id}-slug`}
                          >
                            <input
                              id={`team-${team.id}-slug`}
                              required
                              maxLength={80}
                              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                              value={slug}
                              onChange={(event) => setSlug(event.target.value)}
                              className={INPUT}
                            />
                          </CompactField>
                          <CompactField
                            label={t("admin.catalog.teams.abbreviation")}
                            htmlFor={`team-${team.id}-abbreviation`}
                          >
                            <input
                              id={`team-${team.id}-abbreviation`}
                              maxLength={16}
                              value={abbreviation}
                              onChange={(event) => setAbbreviation(event.target.value)}
                              className={INPUT}
                            />
                          </CompactField>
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
