import type { Translate } from "@/lib/i18n";
import {
  adminErrorMessage,
  catalogDeleteErrorMessage,
} from "@/lib/admin";
import { AdminApiError } from "@/lib/admin-api";

export function errorText(error: unknown, t: Translate): string {
  return error instanceof AdminApiError
    ? adminErrorMessage(error.status, t)
    : t("admin.error.unexpected");
}

export function deleteErrorText(error: unknown, t: Translate): string {
  if (error instanceof AdminApiError) {
    return error.status === 409
      ? catalogDeleteErrorMessage(error.detail, t)
      : adminErrorMessage(error.status, t);
  }
  return t("admin.error.unexpected");
}

export function formatDate(value: string | null): string {
  return value ?? "—";
}
