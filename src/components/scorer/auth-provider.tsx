"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiError } from "@/lib/scorer/api";
import {
  clearToken,
  getToken,
  login as loginRequest,
  logout as logoutRequest,
  me,
  type AuthSession,
  type AuthUser,
  type Membership,
  type ScoringOrganization,
} from "@/lib/scorer/auth";
import { clearOfflineData, offlineDataCounts } from "@/lib/scorer/local-data";

interface AuthContextValue {
  user: AuthUser | null;
  memberships: Membership[];
  scoringOrganizations: ScoringOrganization[];
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthSession>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [scoringOrganizations, setScoringOrganizations] = useState<
    ScoringOrganization[]
  >([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setMemberships([]);
      setScoringOrganizations([]);
      setLoading(false);
      return;
    }

    try {
      const session = await me();
      setUser(session.user);
      setMemberships(session.memberships);
      setScoringOrganizations(session.scoringOrganizations ?? []);
    } catch (error) {
      // A 401 already cleared the token; a network failure keeps the session
      // on this device so offline scoring still works.
      if (error instanceof ApiError && error.status === 401) {
        clearToken();
        setUser(null);
        setMemberships([]);
        setScoringOrganizations([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh]);

  useEffect(() => {
    function expired(): void {
      setUser(null);
      setMemberships([]);
      setScoringOrganizations([]);
    }

    window.addEventListener("olb-auth-expired", expired);
    return () => window.removeEventListener("olb-auth-expired", expired);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await loginRequest(email, password);
    setUser(session.user);
    setMemberships(session.memberships);
    setScoringOrganizations(session.scoringOrganizations ?? []);
    setLoading(false);
    if (!session.scoringOrganizations) {
      // The login response does not carry the additive field; `/auth/me`
      // does, and the organisation selector needs it without a reload.
      try {
        const full = await me();
        setScoringOrganizations(full.scoringOrganizations ?? []);
      } catch {
        // Older APIs omit the field; membership fallback still works.
      }
    }
    return session;
  }, []);

  const logout = useCallback(async () => {
    const counts = await offlineDataCounts().catch(() => null);
    if (!counts) {
      // If the outbox cannot be inspected, clearing it could lose local plays.
      throw new Error("offline data is unavailable");
    }
    if (counts.pending > 0 || counts.failed > 0) {
      // The logout dialog must resolve or explicitly delete these first.
      throw new Error("offline data has unsynced events");
    }
    try {
      await logoutRequest();
    } catch {
      // The local token is already gone; a failed revoke must not trap the user.
    } finally {
      setUser(null);
      setMemberships([]);
      setScoringOrganizations([]);
      try {
        // Rosters, keys and synced games are personal data. Pending events
        // were either synced or explicitly discarded by the logout dialog.
        await clearOfflineData();
      } catch {
        // A blocked IndexedDB must not trap the user in a signed-in shell.
      }
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      memberships,
      scoringOrganizations,
      loading,
      login,
      logout,
      refresh,
    }),
    [
      user,
      memberships,
      scoringOrganizations,
      loading,
      login,
      logout,
      refresh,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de AuthProvider.");
  }
  return context;
}
