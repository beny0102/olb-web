"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import type { AdminMembership, AdminUser } from "@/lib/admin";
import { AdminApiError } from "@/lib/admin-api";
import {
  createMembership,
  membershipPayload,
  validateMembershipForm,
  type MembershipFormErrors,
  type MembershipFormValues,
} from "@/lib/admin-users";
import { FormMessage, UserField as Field, type Message } from "../shared/primitives";
import { EMPTY, USERS_BUTTON as BUTTON, USERS_INPUT as INPUT } from "../shared/styles";
import { Card } from "./card";
import { userErrorText } from "./errors";
import { ScopePicker, type ScopeOptions } from "./scope-picker";

const EMPTY_MEMBERSHIP_FORM: MembershipFormValues = {
  userId: "",
  scopeType: "organization",
  scopeId: "",
  role: "viewer",
};

export function MembershipCard({
  token,
  users,
  options,
  onCreated,
  onAuthError,
}: {
  token: string;
  users: AdminUser[];
  options: ScopeOptions;
  onCreated: (membership: AdminMembership) => void;
  onAuthError: (message: string) => void;
}) {
  const [values, setValues] = useState<MembershipFormValues>(EMPTY_MEMBERSHIP_FORM);
  const [errors, setErrors] = useState<MembershipFormErrors>({});
  const [message, setMessage] = useState<Message>(null);
  const [pending, setPending] = useState(false);
  const { t } = useI18n();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateMembershipForm(values, t);
    setErrors(nextErrors);
    setMessage(null);
    if (Object.keys(nextErrors).length > 0) return;

    setPending(true);
    try {
      const membership = await createMembership(token, membershipPayload(values));
      onCreated(membership);
      setValues((current) => ({ ...current, scopeId: "" }));
      setMessage({ kind: "ok", text: t("admin.users.membership.success") });
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) {
        onAuthError(userErrorText(error, t));
        return;
      }
      setMessage({
        kind: "error",
        text: userErrorText(error, t, "create-membership"),
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <Card
      testId="form-membership"
      kicker={t("admin.users.membership.step")}
      title={t("admin.users.membership.title")}
      description={t("admin.users.membership.description")}
    >
      {users.length === 0 ? (
        <p className={EMPTY}>{t("admin.users.membership.empty")}</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field
            label={t("admin.users.membership.user")}
            htmlFor="membership-user"
            error={errors.userId}
          >
            <select
              id="membership-user"
              value={values.userId}
              onChange={(event) => {
                setValues((current) => ({ ...current, userId: event.target.value }));
                setErrors((current) => {
                  if (!("userId" in current)) return current;
                  const next = { ...current };
                  delete next.userId;
                  return next;
                });
              }}
              className={INPUT}
            >
              <option value="">{t("admin.common.select")}</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.email} · {user.name}
                </option>
              ))}
            </select>
          </Field>
          <ScopePicker
            idPrefix="membership"
            value={values}
            options={options}
            errors={errors}
            onChange={(next) => {
              setValues((current) => ({ ...current, ...next }));
              setErrors((current) => {
                const remaining = { ...current };
                delete remaining.scopeType;
                delete remaining.scopeId;
                delete remaining.role;
                return remaining;
              });
            }}
          />
          <FormMessage message={message} />
          <button type="submit" disabled={pending} className={`${BUTTON} w-full`}>
            {pending
              ? t("admin.users.membership.pending")
              : t("admin.users.membership.submit")}
          </button>
        </form>
      )}
    </Card>
  );
}
