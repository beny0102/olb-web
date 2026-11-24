import type { Metadata } from "next";
import { UsersConsole } from "@/components/admin/users-console";
import { PortalFooter } from "@/components/portal/footer";
import { PortalHeader } from "@/components/portal/header";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t("admin.users.meta.title"),
    description: t("admin.users.meta.description"),
  };
}

export default function AdminUsersPage() {
  return (
    <>
      <PortalHeader active="admin" />
      <main>
        <UsersConsole />
      </main>
      <PortalFooter />
    </>
  );
}
