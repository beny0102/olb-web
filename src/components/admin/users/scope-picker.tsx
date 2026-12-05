"use client";

import { useI18n } from "@/components/i18n-provider";
import {
  ROLE_OPTIONS,
  SCOPE_TYPE_OPTIONS,
  roleLabel,
  scopeTypeLabel,
  type MembershipDraft,
  type MembershipFormErrors,
} from "@/lib/admin-users";
import type { AdminRole, AdminScopeType } from "@/lib/admin";
import { UserField } from "../shared/primitives";
import { USERS_INPUT as INPUT } from "../shared/styles";

export interface ScopeOption {
  id: string;
  label: string;
}

export interface ScopeOptions {
  organization: ScopeOption[];
  competition: ScopeOption[];
  team_season: ScopeOption[];
}

export function ScopePicker({
  idPrefix,
  value,
  options,
  errors,
  onChange,
}: {
  idPrefix: string;
  value: MembershipDraft;
  options: ScopeOptions;
  errors?: MembershipFormErrors;
  onChange: (next: MembershipDraft) => void;
}) {
  const { t } = useI18n();
  const scopes = options[value.scopeType];

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <UserField
        label={t("admin.users.scope.type")}
        htmlFor={`${idPrefix}-scope-type`}
        error={errors?.scopeType}
      >
        <select
          id={`${idPrefix}-scope-type`}
          value={value.scopeType}
          onChange={(event) =>
            onChange({
              ...value,
              scopeType: event.target.value as AdminScopeType,
              scopeId: "",
            })
          }
          className={INPUT}
        >
          {SCOPE_TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {scopeTypeLabel(option.value, t)}
            </option>
          ))}
        </select>
      </UserField>
      <UserField
        label={t("admin.users.scope.scope")}
        htmlFor={`${idPrefix}-scope-id`}
        error={errors?.scopeId}
        hint={scopes.length === 0 ? t("admin.users.scope.noScopes") : undefined}
      >
        <select
          id={`${idPrefix}-scope-id`}
          value={value.scopeId}
          onChange={(event) => onChange({ ...value, scopeId: event.target.value })}
          className={INPUT}
        >
          <option value="">{t("admin.common.select")}</option>
          {scopes.map((scope) => (
            <option key={scope.id} value={scope.id}>
              {scope.label}
            </option>
          ))}
        </select>
      </UserField>
      <UserField
        label={t("admin.users.scope.role")}
        htmlFor={`${idPrefix}-role`}
        error={errors?.role}
      >
        <select
          id={`${idPrefix}-role`}
          value={value.role}
          onChange={(event) => onChange({ ...value, role: event.target.value as AdminRole })}
          className={INPUT}
        >
          {ROLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {roleLabel(option.value, t)}
            </option>
          ))}
        </select>
      </UserField>
    </div>
  );
}
