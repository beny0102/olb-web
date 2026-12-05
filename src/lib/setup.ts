import type { Translate } from "./i18n/types";
import { adminErrorMessage } from "./admin";
import { AdminApiError, adminApiBase } from "./admin-api";
import {
  PASSWORD_MIN_LENGTH,
  passwordPolicyErrorMessage,
} from "./password-policy";

/**
 * Browser-only client for the first-run setup routes.
 * `NEXT_PUBLIC_API_URL` is inlined at build time; no server-only imports.
 */
const TIMEOUT_MS = 8000;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SETUP_PASSWORD_MIN_LENGTH = PASSWORD_MIN_LENGTH;

export interface SetupStatus {
  required: boolean;
}

export interface SetupFormValues {
  token: string;
  organizationName: string;
  organizationSlug: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
  confirmPassword: string;
}

export type SetupField = keyof SetupFormValues;
export type SetupErrors = Partial<Record<SetupField, string>>;

interface SetupRequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
}

function readJson(text: string): unknown {
  if (text.length === 0) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function apiMessage(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  const message = (payload as { message?: unknown }).message;
  if (typeof message === "string") return message;
  if (Array.isArray(message) && typeof message[0] === "string") return message[0];
  return null;
}

function localized(
  t: Translate | undefined,
  key: string,
  fallback: string,
  values?: Record<string, string | number>,
): string {
  if (!t) return fallback;
  const value = t(key, values);
  return value === key ? fallback : value;
}

async function request<T>(
  path: string,
  options: SetupRequestOptions = {},
  t?: Translate,
): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${adminApiBase()}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut =
      typeof DOMException !== "undefined" &&
      error instanceof DOMException &&
      error.name === "TimeoutError";
    throw new AdminApiError(
      0,
      timedOut
        ? localized(
            t,
            "scorer.setupWizard.error.timeout",
            "La API tardó demasiado en responder. Inténtalo de nuevo.",
          )
        : setupErrorMessage(0, t),
    );
  }

  const payload = readJson(await response.text());
  if (!response.ok) {
    const detail = apiMessage(payload);
    throw new AdminApiError(
      response.status,
      passwordPolicyErrorMessage(detail, t) ?? setupErrorMessage(response.status, t),
      detail,
      payload,
    );
  }
  return payload as T;
}

export async function setupStatus(t?: Translate): Promise<SetupStatus> {
  const payload = await request<SetupStatus | null>("/setup/status", {}, t);
  return { required: payload?.required === true };
}

export async function submitSetup(values: SetupFormValues, t?: Translate): Promise<void> {
  await request<unknown>("/setup", { method: "POST", body: setupPayload(values) }, t);
}

function setupPayload(values: SetupFormValues): unknown {
  return {
    token: values.token.trim(),
    organization: {
      name: values.organizationName.trim(),
      slug: values.organizationSlug.trim(),
    },
    admin: {
      name: values.adminName.trim(),
      email: values.adminEmail.trim(),
      password: values.adminPassword,
    },
  };
}

/** Lowercase kebab-case identifier: strips accents and collapses punctuation. */
export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function validateSetupForm(
  values: SetupFormValues,
  t?: Translate,
): SetupErrors {
  const errors: SetupErrors = {};

  if (values.token.trim().length === 0) {
    errors.token = localized(
      t,
      "scorer.setupWizard.error.tokenRequired",
      "El token de configuración es obligatorio.",
    );
  }

  if (values.organizationName.trim().length === 0) {
    errors.organizationName = localized(
      t,
      "scorer.setupWizard.error.orgNameRequired",
      "El nombre de la liga es obligatorio.",
    );
  }

  const slug = values.organizationSlug.trim();
  if (slug.length === 0) {
    errors.organizationSlug = localized(
      t,
      "scorer.setupWizard.error.orgSlugRequired",
      "El identificador de la liga es obligatorio.",
    );
  } else if (!SLUG_PATTERN.test(slug)) {
    errors.organizationSlug = localized(
      t,
      "scorer.setupWizard.error.orgSlugInvalid",
      "Usa minúsculas, números y guiones, sin empezar ni acabar en guion.",
    );
  }

  if (values.adminName.trim().length === 0) {
    errors.adminName = localized(
      t,
      "scorer.setupWizard.error.adminNameRequired",
      "El nombre del administrador es obligatorio.",
    );
  }

  const email = values.adminEmail.trim();
  if (email.length === 0) {
    errors.adminEmail = localized(
      t,
      "scorer.setupWizard.error.emailRequired",
      "El correo es obligatorio.",
    );
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.adminEmail = localized(
      t,
      "scorer.setupWizard.error.emailInvalid",
      "Escribe un correo válido.",
    );
  }

  if (values.adminPassword.length < SETUP_PASSWORD_MIN_LENGTH) {
    errors.adminPassword = localized(
      t,
      "scorer.setupWizard.error.passwordMin",
      `La contraseña debe tener al menos ${SETUP_PASSWORD_MIN_LENGTH} caracteres.`,
      { min: SETUP_PASSWORD_MIN_LENGTH },
    );
  }

  if (values.confirmPassword !== values.adminPassword) {
    errors.confirmPassword = localized(
      t,
      "scorer.setupWizard.error.passwordMismatch",
      "Las contraseñas no coinciden.",
    );
  }

  return errors;
}

/** Spanish copy by default; the page passes a translator for the active locale. */
export function setupErrorMessage(status: number, t?: Translate): string {
  switch (status) {
    case 0:
      return localized(
        t,
        "scorer.setupWizard.error.connect",
        "No se pudo conectar con la API. Comprueba que esté en marcha y que la URL sea correcta.",
      );
    case 400:
      return localized(
        t,
        "scorer.setupWizard.error.badRequest",
        "La API rechazó los datos. Revisa los campos del formulario.",
      );
    case 401:
      return localized(
        t,
        "scorer.setupWizard.error.invalidToken",
        "Token de configuración inválido.",
      );
    case 409:
      return localized(
        t,
        "scorer.setupWizard.error.alreadyConfigured",
        "La liga ya está configurada. Inicia sesión en la consola.",
      );
    case 429:
      return localized(
        t,
        "scorer.setupWizard.error.tooMany",
        "Demasiados intentos. Espera un minuto y vuelve a intentarlo.",
      );
    case 503:
      return localized(
        t,
        "scorer.setupWizard.error.unavailable",
        "La configuración no está disponible ahora mismo. Vuelve a intentarlo en unos minutos.",
      );
    default:
      return adminErrorMessage(status, t);
  }
}
