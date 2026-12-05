import { AdminApiError } from "@/lib/admin-api";
import { adminConflictMessage, adminErrorMessage } from "@/lib/admin";
import type { Translate } from "@/lib/i18n";

export function adminErrorText(error: unknown, t: Translate): string {
  if (!(error instanceof AdminApiError)) return t("admin.error.unexpected");
  return error.status === 409
    ? adminConflictMessage(error.detail, t)
    : adminErrorMessage(error.status, t);
}
