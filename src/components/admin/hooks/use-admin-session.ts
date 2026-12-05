"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
  ADMIN_TOKEN_KEY,
  orgAdminMemberships,
  type AdminMembership,
  type AdminOrganization,
  type AdminUser,
} from "@/lib/admin";
import {
  AdminApiError,
  listOrganizations,
  login,
  logout,
  me,
} from "@/lib/admin-api";
import { listUsers } from "@/lib/admin-users";
import { adminErrorMessage } from "@/lib/admin";

export type AdminPhase = "booting" | "login" | "no-access" | "ready";

function adminErrorText(error: unknown, t: (key: string) => string): string {
  if (!(error instanceof AdminApiError)) return t("admin.error.unexpected");
  return adminErrorMessage(error.status, t);
}

export function useAdminSession() {
  const { t } = useI18n();
  const [phase, setPhase] = useState<AdminPhase>("booting");
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [memberships, setMemberships] = useState<AdminMembership[]>([]);
  const [organizations, setOrganizations] = useState<AdminOrganization[]>([]);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [organizationUserCount, setOrganizationUserCount] = useState(0);

  const applyIdentity = useCallback(
    (nextToken: string, nextUser: AdminUser, nextMemberships: AdminMembership[]) => {
      const admin = orgAdminMemberships(nextMemberships);
      setToken(nextToken);
      setUser(nextUser);
      setMemberships(nextMemberships);
      setOrganizationId(admin[0]?.scopeId ?? null);
      setPhase(admin.length > 0 ? "ready" : "no-access");
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    async function restore() {
      const stored = window.localStorage.getItem(ADMIN_TOKEN_KEY);
      if (!stored) {
        setPhase("login");
        return;
      }
      try {
        const identity = await me(stored);
        if (cancelled) return;
        applyIdentity(stored, identity.user, identity.memberships);
      } catch (error) {
        if (cancelled) return;
        if (error instanceof AdminApiError && error.status === 401) {
          window.localStorage.removeItem(ADMIN_TOKEN_KEY);
        }
        setBootError(adminErrorText(error, t));
        setPhase("login");
      }
    }
    void restore();
    return () => {
      cancelled = true;
    };
  }, [applyIdentity, t]);

  useEffect(() => {
    if (phase !== "ready") return;
    listOrganizations()
      .then(setOrganizations)
      .catch(() => setOrganizations([]));
  }, [phase]);

  // A 24 h sliding session can expire while the console is open. Any
  // authenticated 401 dispatches this event; drop the token and reopen login
  // instead of leaving a signed-in shell that only shows request errors.
  useEffect(() => {
    function expired(): void {
      try {
        window.localStorage.removeItem(ADMIN_TOKEN_KEY);
      } catch {
        // Blocked storage must not trap the user in the console.
      }
      setToken(null);
      setUser(null);
      setMemberships([]);
      setOrganizations([]);
      setOrganizationId(null);
      setBootError(t("admin.session.expired"));
      setPhase("login");
    }

    window.addEventListener("olb-auth-expired", expired);
    return () => window.removeEventListener("olb-auth-expired", expired);
  }, [t]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    listUsers(token)
      .then((rows) => {
        if (!cancelled) setOrganizationUserCount(rows.length);
      })
      .catch(() => {
        if (!cancelled) setOrganizationUserCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleLogin(email: string, password: string) {
    const session = await login(email, password);
    window.localStorage.setItem(ADMIN_TOKEN_KEY, session.token);
    setBootError(null);
    applyIdentity(session.token, session.user, session.memberships);
  }

  async function handleLogout() {
    if (token) {
      await logout(token).catch(() => undefined);
    }
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken(null);
    setUser(null);
    setMemberships([]);
    setOrganizationId(null);
    setPhase("login");
  }

  return {
    phase,
    token,
    user,
    memberships,
    organizations,
    organizationId,
    setOrganizationId,
    bootError,
    organizationUserCount,
    handleLogin,
    handleLogout,
  };
}
