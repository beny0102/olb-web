"use client";

import { Fragment, useMemo, useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import type { AdminMembership, AdminUser } from "@/lib/admin";
import { AdminApiError } from "@/lib/admin-api";
import {
  USER_PASSWORD_MIN_LENGTH,
  deleteMembership,
  membershipScopeLabel,
  resetUserPassword,
  roleLabel,
  updateUserStatus,
  userStatusLabel,
  validatePassword,
  type ScopeNames,
} from "@/lib/admin-users";
import { PASSWORD_MAX_LENGTH } from "@/lib/password-policy";
import { FormMessage, UserField as Field, type Message } from "../shared/primitives";
import {
  SMALL_BUTTON,
  SMALL_DANGER,
  USERS_INPUT as INPUT,
} from "../shared/styles";
import { userErrorText } from "./errors";

export function UsersTable({
  token,
  users,
  memberships,
  names,
  onUserUpdated,
  onMembershipRemoved,
  onAuthError,
}: {
  token: string;
  users: AdminUser[];
  memberships: AdminMembership[];
  names: ScopeNames;
  onUserUpdated: (user: AdminUser) => void;
  onMembershipRemoved: (membershipId: string) => void;
  onAuthError: (message: string) => void;
}) {
  const [message, setMessage] = useState<Message>(null);
  const [pendingUser, setPendingUser] = useState<string | null>(null);
  const [passwordFor, setPasswordFor] = useState<string | null>(null);
  const [passwordValue, setPasswordValue] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<Message>(null);
  const [passwordPending, setPasswordPending] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<AdminMembership | null>(null);
  const [removeMessage, setRemoveMessage] = useState<Message>(null);
  const [removePending, setRemovePending] = useState(false);
  const { t } = useI18n();

  const byUser = useMemo(() => {
    const map = new Map<string, AdminMembership[]>();
    for (const membership of memberships) {
      const rows = map.get(membership.userId);
      if (rows) rows.push(membership);
      else map.set(membership.userId, [membership]);
    }
    return map;
  }, [memberships]);

  const userById = useMemo(() => {
    const map = new Map<string, AdminUser>();
    for (const user of users) map.set(user.id, user);
    return map;
  }, [users]);

  function openPassword(userId: string) {
    setPasswordFor((current) => (current === userId ? null : userId));
    setPasswordValue("");
    setPasswordError(null);
    setPasswordMessage(null);
  }

  async function toggleStatus(user: AdminUser) {
    const next = user.status === "active" ? "disabled" : "active";
    setPendingUser(user.id);
    setMessage(null);
    try {
      const updated = await updateUserStatus(token, user.id, next);
      onUserUpdated(updated);
      setMessage({
        kind: "ok",
        text: t(
          next === "disabled"
            ? "admin.users.status.disabled"
            : "admin.users.status.enabled",
          { email: updated.email },
        ),
      });
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) {
        onAuthError(userErrorText(error, t));
        return;
      }
      setMessage({
        kind: "error",
        text: userErrorText(error, t, "update-user"),
      });
    } finally {
      setPendingUser(null);
    }
  }

  async function submitPassword(event: FormEvent<HTMLFormElement>, user: AdminUser) {
    event.preventDefault();
    const validation = validatePassword(passwordValue, t);
    setPasswordError(validation);
    setPasswordMessage(null);
    if (validation) return;

    setPasswordPending(true);
    try {
      const result = await resetUserPassword(token, user.id, passwordValue);
      setPasswordValue("");
      setPasswordMessage({
        kind: "ok",
        text: t("admin.users.password.success", { count: result.sessionsRevoked }),
      });
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) {
        onAuthError(userErrorText(error, t));
        return;
      }
      setPasswordMessage({
        kind: "error",
        text: userErrorText(error, t, "update-user"),
      });
    } finally {
      setPasswordPending(false);
    }
  }

  async function confirmRemove() {
    if (!removeTarget) return;
    setRemovePending(true);
    setRemoveMessage(null);
    try {
      await deleteMembership(token, removeTarget.id);
      onMembershipRemoved(removeTarget.id);
      setRemoveTarget(null);
      setMessage({ kind: "ok", text: t("admin.users.remove.success") });
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) {
        onAuthError(userErrorText(error, t));
        return;
      }
      setRemoveMessage({
        kind: "error",
        text: userErrorText(error, t, "delete-membership"),
      });
    } finally {
      setRemovePending(false);
    }
  }

  const removeUser = removeTarget ? userById.get(removeTarget.userId) : null;

  return (
    <section data-testid="list-users" className="min-w-0 border border-line-strong bg-raised">
      <div className="h-1 bg-band" />
      <div className="p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="font-label-caps text-label-caps uppercase text-accent">
              {t("admin.users.table.kicker")}
            </span>
            <h2 className="mt-1 font-display text-headline-sm uppercase text-ink">
              {t("admin.users.table.title")}
            </h2>
            <p className="mt-2 font-body text-body-sm text-ink-muted">
              {t("admin.users.table.description")}
            </p>
          </div>
          <span className="font-tabular-stats text-tabular-stats text-ink">{users.length}</span>
        </div>

        <div className="mt-4">
          <FormMessage message={message} />
        </div>

        {removeTarget ? (
          <div
            role="alert"
            className="mt-4 border-l-4 border-accent bg-accent-soft px-3 py-2"
          >
            <p className="font-body text-body-sm text-ink">
              {t("admin.users.remove.confirmBefore")}{" "}
              <strong>{roleLabel(removeTarget.role, t)}</strong>{" "}
              {t("admin.users.remove.confirmMiddle")}{" "}
              <strong>{membershipScopeLabel(removeTarget, names)}</strong>
              {removeUser
                ? ` ${t("admin.users.remove.confirmFor", { email: removeUser.email })}`
                : "?"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={removePending}
                className={SMALL_DANGER}
                onClick={() => void confirmRemove()}
              >
                {removePending
                  ? t("admin.users.remove.pending")
                  : t("admin.users.remove.confirmButton")}
              </button>
              <button
                type="button"
                disabled={removePending}
                className={SMALL_BUTTON}
                onClick={() => {
                  setRemoveTarget(null);
                  setRemoveMessage(null);
                }}
              >
                {t("admin.users.remove.cancel")}
              </button>
            </div>
            <div className="mt-2">
              <FormMessage message={removeMessage} />
            </div>
          </div>
        ) : null}

        {users.length === 0 ? (
          <p className="mt-4 font-body text-body-sm text-ink-muted">
            {t("admin.users.page.empty")}
          </p>
        ) : (
          <div className="mt-4 w-full overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-band bg-table-head">
                  <th className="px-3 py-2 font-label-caps text-label-caps uppercase text-ink">
                    {t("admin.users.table.email")}
                  </th>
                  <th className="px-3 py-2 font-label-caps text-label-caps uppercase text-ink">
                    {t("admin.users.table.name")}
                  </th>
                  <th className="px-3 py-2 font-label-caps text-label-caps uppercase text-ink">
                    {t("admin.users.table.status")}
                  </th>
                  <th className="px-3 py-2 font-label-caps text-label-caps uppercase text-ink">
                    {t("admin.users.table.memberships")}
                  </th>
                  <th className="px-3 py-2 font-label-caps text-label-caps uppercase text-ink">
                    {t("admin.users.table.actions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user, index) => {
                  const rows = byUser.get(user.id) ?? [];
                  const active = user.status === "active";
                  return (
                    <Fragment key={user.id}>
                      <tr
                        data-testid={`user-row-${user.id}`}
                        className={
                          index % 2 === 0
                            ? "border-b border-line bg-raised align-top"
                            : "border-b border-line bg-table-alt align-top"
                        }
                      >
                        <td className="px-3 py-3 font-mono text-[12px] whitespace-nowrap text-ink">
                          {user.email}
                        </td>
                        <td className="px-3 py-3 font-body text-body-sm text-ink">
                          {user.name}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={
                              active
                                ? "inline-flex border border-band bg-surface-low px-2 py-0.5 font-label-caps text-label-caps uppercase text-ink"
                                : "inline-flex border border-line-strong bg-surface px-2 py-0.5 font-label-caps text-label-caps uppercase text-ink-muted"
                            }
                          >
                            {userStatusLabel(user.status, t)}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          {rows.length === 0 ? (
                            <span className="font-body text-body-sm text-accent">
                              {t("admin.users.table.noMembership")}
                            </span>
                          ) : (
                            <ul className="space-y-1.5">
                              {rows.map((membership) => (
                                <li
                                  key={membership.id}
                                  className="flex flex-wrap items-center gap-1.5"
                                >
                                  <span className="border border-line-strong bg-raised px-1.5 py-0.5 font-label-caps text-label-caps uppercase text-ink">
                                    {roleLabel(membership.role, t)}
                                  </span>
                                  <span className="font-body text-body-sm text-ink-muted">
                                    {membershipScopeLabel(membership, names)}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={t("admin.users.table.removeAria", {
                                      role: roleLabel(membership.role, t),
                                      scope: membershipScopeLabel(membership, names),
                                    })}
                                    className="font-label-caps text-[10px] uppercase tracking-[0.08em] text-accent underline underline-offset-2"
                                    onClick={() => {
                                      setRemoveTarget(membership);
                                      setRemoveMessage(null);
                                    }}
                                  >
                                    {t("admin.users.table.remove")}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              className={active ? SMALL_DANGER : SMALL_BUTTON}
                              disabled={pendingUser === user.id}
                              onClick={() => void toggleStatus(user)}
                            >
                              {active
                                ? t("admin.users.table.disable")
                                : t("admin.users.table.enable")}
                            </button>
                            <button
                              type="button"
                              className={SMALL_BUTTON}
                              onClick={() => openPassword(user.id)}
                            >
                              {t("admin.users.table.password")}
                            </button>
                          </div>
                        </td>
                      </tr>
                      {passwordFor === user.id ? (
                        <tr className="border-b border-line bg-surface-low">
                          <td colSpan={5} className="px-3 py-3">
                            <form
                              onSubmit={(event) => void submitPassword(event, user)}
                              className="flex flex-col gap-3 md:flex-row md:items-end"
                            >
                              <div className="w-full md:max-w-sm">
                                <Field
                                  label={t("admin.users.password.new")}
                                  htmlFor={`password-${user.id}`}
                                  hint={t("admin.users.password.hint", {
                                    min: USER_PASSWORD_MIN_LENGTH,
                                  })}
                                  error={passwordError ?? undefined}
                                >
                                  <input
                                    id={`password-${user.id}`}
                                    type="password"
                                    autoComplete="new-password"
                                    maxLength={PASSWORD_MAX_LENGTH}
                                    value={passwordValue}
                                    onChange={(event) => setPasswordValue(event.target.value)}
                                    className={INPUT}
                                  />
                                </Field>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="submit"
                                  disabled={passwordPending}
                                  className={SMALL_BUTTON}
                                >
                                  {passwordPending
                                    ? t("admin.common.saving")
                                    : t("admin.users.password.change")}
                                </button>
                                <button
                                  type="button"
                                  disabled={passwordPending}
                                  className={SMALL_BUTTON}
                                  onClick={() => openPassword(user.id)}
                                >
                                  {t("admin.users.password.close")}
                                </button>
                              </div>
                            </form>
                            <div className="mt-2">
                              <FormMessage message={passwordMessage} />
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
