import type { Metadata } from "next";
import { AdminConsole } from "@/components/admin/admin-console";
import { PortalFooter } from "@/components/portal/footer";
import { PortalHeader } from "@/components/portal/header";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t("admin.meta.title"),
    description: t("admin.meta.description"),
  };
}

export default function AdminPage() {
  return (
    <>
      <PortalHeader active="admin" />
      <main>
        <AdminConsole />
      </main>
      <PortalFooter />
    </>
  );
}
