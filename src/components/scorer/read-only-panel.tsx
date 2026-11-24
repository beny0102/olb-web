"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import type { Membership } from "@/lib/scorer/auth";
import { primaryMembership, roleLabel } from "@/lib/scorer/roles";
import { useAuth } from "./auth-provider";

const primaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-none border border-accent bg-accent px-space-lg font-label-caps text-label-caps uppercase text-band-ink hover:bg-band";

const secondaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-none border border-line-strong px-space-lg font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent";

export interface ReadOnlyPanelProps {
  gameId: string;
  memberships: readonly Membership[];
  /** Local plays still waiting in the outbox; none are sent with this role. */
  pendingPlays?: number;
  /** Recovered score, shown as plain text. */
  scoreline?: string | null;
  /** Recovered status or inning, shown as plain text. */
  statusLabel?: string | null;
}

/**
 * The panel a signed-in user without a scoring role gets instead of the setup
 * form or the scoring controls. The API stays the authority; this keeps the
 * user from scoring into an outbox that will only answer 403.
 */
export function ReadOnlyPanel({
  gameId,
  memberships,
  pendingPlays = 0,
  scoreline,
  statusLabel,
}: ReadOnlyPanelProps) {
  const { t } = useI18n();
  const router = useRouter();
  const { logout } = useAuth();
  const [leaving, setLeaving] = useState(false);

  const membership = primaryMembership(memberships);
  const role = membership ? roleLabel(membership.role, t) : null;

  async function handleLogout(): Promise<void> {
    setLeaving(true);
    try {
      await logout();
      router.replace("/score");
    } finally {
      setLeaving(false);
    }
  }

  return (
    <section className="border border-line-strong bg-raised px-space-md py-space-md">
      <h2 className="font-display text-headline-sm text-ink">{t("scorer.readOnly.title")}</h2>

      {statusLabel ? (
        <p className="mt-space-xs font-label-caps text-label-caps uppercase text-ink-muted">
          {statusLabel}
        </p>
      ) : null}

      {scoreline ? (
        <p className="mt-space-xs font-display text-headline-lg-mobile text-ink">
          {scoreline}
        </p>
      ) : null}

      <p className="mt-space-sm font-body text-body-md text-ink">
        {role
          ? t("scorer.readOnly.yourRole", { role })
          : t("scorer.readOnly.noRole")}
      </p>

      <p className="mt-space-xs font-body text-body-md text-ink-muted">
        {t("scorer.readOnly.explanation")}
      </p>

      {pendingPlays > 0 ? (
        <p
          role="status"
          className="mt-space-sm border-l-4 border-gold bg-surface-low px-space-sm py-space-sm font-body text-body-sm text-ink"
        >
          {t(
            pendingPlays === 1
              ? "scorer.readOnly.pending.one"
              : "scorer.readOnly.pending.other",
            { count: pendingPlays },
          )}
        </p>
      ) : null}

      <div className="mt-space-md flex flex-wrap gap-space-sm">
        <Link href={`/score/${gameId}/verify`} className={primaryButton}>
          {t("scorer.readOnly.verify")}
        </Link>
        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={leaving}
          className={secondaryButton}
        >
          {leaving ? t("scorer.session.leaving") : t("scorer.session.logout")}
        </button>
      </div>
    </section>
  );
}
