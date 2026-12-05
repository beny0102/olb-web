"use client";

import { Fragment, useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
  playerDeleteNeedsForce,
  playerUpdatePayload,
  type AdminPlayer,
} from "@/lib/admin";
import { guardianEraseErrorMessage } from "@/lib/admin-privacy";
import {
  AdminApiError,
  deletePlayer,
  eraseGuardianData,
  grantNameConsent,
  revokeNameConsent,
  updatePlayer,
} from "@/lib/admin-api";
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
      if (
        error instanceof AdminApiError &&
        error.status === 409 &&
        playerDeleteNeedsForce(error.detail)
      ) {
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
                          <CompactField
                            label={t("admin.catalog.players.firstName")}
                            htmlFor={`player-${player.id}-first`}
                          >
                            <input
                              id={`player-${player.id}-first`}
                              required
                              maxLength={120}
                              value={firstName}
                              onChange={(event) => setFirstName(event.target.value)}
                              className={INPUT}
                            />
                          </CompactField>
                          <CompactField
                            label={t("admin.catalog.players.lastName")}
                            htmlFor={`player-${player.id}-last`}
                          >
                            <input
                              id={`player-${player.id}-last`}
                              required
                              maxLength={120}
                              value={lastName}
                              onChange={(event) => setLastName(event.target.value)}
                              className={INPUT}
                            />
                          </CompactField>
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
                          <CompactField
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
                          </CompactField>
                          <CompactField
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
                          </CompactField>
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
