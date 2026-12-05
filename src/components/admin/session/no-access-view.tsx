"use client";

import type { AdminUser } from "@/lib/admin";
import { useI18n } from "@/components/i18n-provider";
import { FORM_BUTTON as BUTTON } from "../shared/styles";

export function NoAccessView({
  user,
  onLogout,
}: {
  user: AdminUser;
  onLogout: () => Promise<void>;
}) {
  const { t } = useI18n();
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-12 md:px-8">
      <section className="border border-line-strong bg-raised">
        <div className="h-1 bg-accent" />
        <div className="p-6 md:p-8">
          <span className="font-label-caps text-label-caps uppercase text-accent">
            {t("admin.noAccess.kicker")}
          </span>
          <h1 className="mt-1 font-display text-headline-md uppercase text-ink">
            {t("admin.noAccess.title")}
          </h1>
          <p className="mt-2 font-body text-body-md text-ink-muted">
            {t("admin.noAccess.introBefore")} <span className="font-mono">{user.email}</span>{" "}
            {t("admin.noAccess.introRoleBefore")} <span className="font-mono">org_admin</span>
            {t("admin.noAccess.introAfter")}
          </p>
          <p className="mt-4 border-l-4 border-gold bg-surface-low px-3 py-2 font-mono text-[12px] break-all text-ink">
            admin@liga-metropolitana.olb · olb-demo-admin
          </p>
          <button
            type="button"
            onClick={() => void onLogout()}
            className={`${BUTTON} mt-6`}
          >
            {t("admin.noAccess.logout")}
          </button>
        </div>
      </section>
    </div>
  );
}
