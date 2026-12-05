"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { AdminApiError } from "@/lib/admin-api";
import { PASSWORD_MAX_LENGTH } from "@/lib/password-policy";
import {
  USER_PASSWORD_MIN_LENGTH,
  createUser,
  createUserPayload,
  roleLabel,
  validateMembershipForm,
  validateUserForm,
  type CreateUserResponse,
  type MembershipDraft,
  type MembershipFormErrors,
  type UserFormErrors,
  type UserFormValues,
} from "@/lib/admin-users";
import { FormMessage, UserField as Field, type Message } from "../shared/primitives";
import {
  LABEL,
  SMALL_BUTTON,
  SMALL_DANGER,
  USERS_BUTTON as BUTTON,
  USERS_INPUT as INPUT,
} from "../shared/styles";
import { Card } from "./card";
import { userErrorText } from "./errors";
import { ScopePicker, type ScopeOptions } from "./scope-picker";

const EMPTY_USER_FORM: UserFormValues = { name: "", email: "", password: "" };
const EMPTY_MEMBERSHIP: MembershipDraft = {
  scopeType: "organization",
  scopeId: "",
  role: "viewer",
};

export function CreateUserCard({
  token,
  options,
  onCreated,
  onAuthError,
}: {
  token: string;
  options: ScopeOptions;
  onCreated: (response: CreateUserResponse) => void;
  onAuthError: (message: string) => void;
}) {
  const [values, setValues] = useState<UserFormValues>(EMPTY_USER_FORM);
  const [errors, setErrors] = useState<UserFormErrors>({});
  const [draft, setDraft] = useState<MembershipDraft>(EMPTY_MEMBERSHIP);
  const [draftErrors, setDraftErrors] = useState<MembershipFormErrors>({});
  const [drafts, setDrafts] = useState<MembershipDraft[]>([]);
  const [draftMessage, setDraftMessage] = useState<Message>(null);
  const [message, setMessage] = useState<Message>(null);
  const [pending, setPending] = useState(false);
  const { t } = useI18n();

  function update(field: keyof UserFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function addDraft() {
    const nextErrors = validateMembershipForm(draft, t);
    setDraftErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    const duplicate = drafts.some(
      (row) =>
        row.scopeType === draft.scopeType &&
        row.scopeId === draft.scopeId &&
        row.role === draft.role,
    );
    if (duplicate) {
      setDraftMessage({ kind: "error", text: t("admin.users.create.duplicate") });
      return;
    }
    setDrafts((current) => [...current, draft]);
    setDraft({ ...EMPTY_MEMBERSHIP, scopeType: draft.scopeType });
    setDraftErrors({});
    setDraftMessage(null);
  }

  function removeDraft(index: number) {
    setDrafts((current) => current.filter((_, position) => position !== index));
    setMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateUserForm(values, t);
    setErrors(nextErrors);
    setMessage(null);
    if (Object.keys(nextErrors).length > 0) return;
    if (drafts.length === 0) return;

    setPending(true);
    try {
      const response = await createUser(token, createUserPayload(values, drafts));
      onCreated(response);
      setValues(EMPTY_USER_FORM);
      setDrafts([]);
      setDraft(EMPTY_MEMBERSHIP);
      setDraftErrors({});
      setDraftMessage(null);
      setMessage({
        kind: "ok",
        text: t(
          drafts.length === 1
            ? "admin.users.create.success.one"
            : "admin.users.create.success.other",
          { count: drafts.length },
        ),
      });
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) {
        onAuthError(userErrorText(error, t));
        return;
      }
      setMessage({
        kind: "error",
        text: userErrorText(error, t, "create-user"),
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <Card
      testId="form-create-user"
      kicker={t("admin.users.create.step")}
      title={t("admin.users.create.title")}
      description={t("admin.users.create.description")}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={t("admin.users.create.name")} htmlFor="user-name" error={errors.name}>
          <input
            id="user-name"
            value={values.name}
            onChange={(event) => update("name", event.target.value)}
            maxLength={120}
            className={INPUT}
            placeholder={t("admin.users.create.namePlaceholder")}
          />
        </Field>
        <Field label={t("admin.users.create.email")} htmlFor="user-email" error={errors.email}>
          <input
            id="user-email"
            type="email"
            autoComplete="off"
            value={values.email}
            onChange={(event) => update("email", event.target.value)}
            maxLength={254}
            className={INPUT}
            placeholder={t("admin.users.create.emailPlaceholder")}
          />
        </Field>
        <Field
          label={t("admin.users.create.password")}
          htmlFor="user-password"
          hint={t("admin.users.create.passwordHint", { min: USER_PASSWORD_MIN_LENGTH })}
          error={errors.password}
        >
          <input
            id="user-password"
            type="password"
            autoComplete="new-password"
            maxLength={PASSWORD_MAX_LENGTH}
            value={values.password}
            onChange={(event) => update("password", event.target.value)}
            className={INPUT}
          />
        </Field>

        <div className="border-t border-line pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className={LABEL}>{t("admin.users.create.memberships")}</span>
            <span className="font-tabular-stats text-tabular-stats text-ink">
              {drafts.length}
            </span>
          </div>
          <p className="mt-1 font-body text-body-sm text-ink-muted">
            {t("admin.users.create.membershipsDescription")}
          </p>
          <div className="mt-3">
            <ScopePicker
              idPrefix="create-user"
              value={draft}
              options={options}
              errors={draftErrors}
              onChange={(next) => {
                setDraft(next);
                setDraftErrors({});
                setDraftMessage(null);
              }}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className={SMALL_BUTTON} onClick={addDraft}>
              {t("admin.users.create.add")}
            </button>
            <FormMessage message={draftMessage} />
          </div>

          {drafts.length > 0 ? (
            <ul className="mt-3 border-t border-line">
              {drafts.map((row, index) => (
                <li
                  key={`${row.scopeType}-${row.scopeId}-${row.role}`}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-b-0"
                >
                  <span className="font-body text-body-sm text-ink">
                    {roleLabel(row.role, t)} ·{" "}
                    {options[row.scopeType].find((scope) => scope.id === row.scopeId)?.label ??
                      row.scopeId}
                  </span>
                  <button
                    type="button"
                    className={SMALL_DANGER}
                    onClick={() => removeDraft(index)}
                  >
                    {t("admin.users.create.remove")}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <FormMessage message={message} />
        {drafts.length === 0 ? (
          <p
            id="create-user-membership-required"
            role="status"
            className="border-l-4 border-accent bg-accent-soft px-3 py-2 font-body text-body-sm text-ink"
          >
            {t("admin.users.create.required")}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending || drafts.length === 0}
          aria-describedby={
            drafts.length === 0 ? "create-user-membership-required" : undefined
          }
          className={`${BUTTON} w-full`}
        >
          {pending ? t("admin.users.create.pending") : t("admin.users.create.submit")}
        </button>
      </form>
    </Card>
  );
}
