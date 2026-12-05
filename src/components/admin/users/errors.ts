import { AdminApiError } from "@/lib/admin-api";
import {
  adminUsersErrorMessage,
  type UserAdminAction,
} from "@/lib/admin-users";
import { passwordPolicyErrorMessage } from "@/lib/password-policy";
import type { Translate } from "@/lib/i18n";

export function userErrorText(
  error: unknown,
  t: Translate,
  action: UserAdminAction = "read",
): string {
  if (!(error instanceof AdminApiError)) return t("admin.error.unexpected");
  return (
    passwordPolicyErrorMessage(error.detail, t) ??
    adminUsersErrorMessage(error.status, action, t)
  );
}
