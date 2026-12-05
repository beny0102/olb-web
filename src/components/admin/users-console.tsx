"use client";

import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import { useUsersConsole } from "@/components/admin/hooks/use-users-console";
import { Stat } from "@/components/admin/users/card";
import { CreateUserCard } from "@/components/admin/users/create-user-card";
import { MembershipCard } from "@/components/admin/users/membership-card";
import { SessionCard } from "@/components/admin/users/session-card";
import { UsersTable } from "@/components/admin/users/users-table";
import { USERS_SECONDARY as SECONDARY } from "@/components/admin/shared/styles";

export function UsersConsole() {
  const { t } = useI18n();
  const {
    phase,
    token,
    identity,
    bootError,
    loadError,
    catalogError,
    users,
    memberships,
    names,
    options,
    organizationName,
    reload,
    handleUserCreated,
    handleMembershipCreated,
    handleUserUpdated,
    handleMembershipRemoved,
    handleAuthError,
  } = useUsersConsole();

  if (phase === "booting") {
    return (
      <div className="mx-auto w-full max-w-[1440px] px-4 py-16 md:px-8">
        <p className="font-body text-body-md text-ink-muted">
          {t("admin.session.checking")}
        </p>
      </div>
    );
  }

  if (phase === "login") {
    return <SessionCard mode="login" message={bootError} />;
  }

  if (phase === "forbidden") {
    return <SessionCard mode="forbidden" message={bootError} />;
  }

  return (
    <div>
      <section className="bg-band text-band-ink">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-accent px-2 py-1 font-label-caps text-label-caps uppercase text-band-ink">
              {t("admin.users.page.badge")}
            </span>
            <span className="font-label-caps text-label-caps uppercase text-band-muted">
              org_admin · {identity?.user.email}
            </span>
          </div>
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h1 className="font-display text-display-hero-mobile uppercase sm:text-display-hero">
                {t("admin.users.page.title")}
              </h1>
              <p className="mt-4 max-w-3xl font-body text-body-md text-band-muted">
                {t("admin.users.page.description")}
              </p>
            </div>
            <Link
              href="/admin"
              className="inline-flex min-h-12 shrink-0 items-center border border-band-muted px-4 font-label-caps text-label-caps uppercase text-band-ink transition-colors hover:border-gold"
            >
              {t("admin.users.page.back")}
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
            <Stat label={t("admin.users.page.statUsers")} value={users.length} />
            <Stat label={t("admin.users.page.statMemberships")} value={memberships.length} />
            <Stat label={t("admin.users.page.statOrganization")} value={organizationName} />
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
        {loadError ? (
          <div className="mb-6 border-l-4 border-accent bg-accent-soft px-4 py-3 font-body text-body-sm text-ink">
            {loadError}
          </div>
        ) : null}
        {catalogError ? (
          <div className="mb-6 border-l-4 border-gold bg-surface-low px-4 py-3 font-body text-body-sm text-ink">
            {t("admin.users.page.catalogError", { error: catalogError })}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-body text-body-sm text-ink-muted">
            {t("admin.users.page.note")}
          </p>
          <button type="button" className={SECONDARY} onClick={reload}>
            {t("admin.users.page.refresh")}
          </button>
        </div>

        <div className="mt-4">
          <UsersTable
            token={token as string}
            users={users}
            memberships={memberships}
            names={names}
            onUserUpdated={handleUserUpdated}
            onMembershipRemoved={handleMembershipRemoved}
            onAuthError={handleAuthError}
          />
        </div>

        <div className="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
          <CreateUserCard
            token={token as string}
            options={options}
            onCreated={handleUserCreated}
            onAuthError={handleAuthError}
          />
          <MembershipCard
            token={token as string}
            users={users}
            options={options}
            onCreated={handleMembershipCreated}
            onAuthError={handleAuthError}
          />
        </div>
      </div>
    </div>
  );
}
