import type { Metadata } from "next";
import { LiveGame } from "@/components/live-game";
import { PortalFooter } from "@/components/portal/footer";
import { PortalHeader } from "@/components/portal/header";
import { demoBundle } from "@/lib/demo";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t("portal.demo.metaTitle"),
    description: t("portal.demo.metaDescription"),
  };
}

export default async function DemoPage() {
  const { t } = await getI18n();

  return (
    <>
      <PortalHeader active={null} />
      <main className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
        <div className="flex flex-col gap-6">
          <div className="border-l-4 border-accent bg-surface-low p-4">
            <p className="font-label-caps text-label-caps uppercase text-accent">
              {t("portal.demo.kicker")}
            </p>
            <p className="mt-2 max-w-2xl font-body text-body-sm leading-relaxed text-ink-muted">
              {t("portal.demo.body")}
            </p>
          </div>

          <LiveGame
            game={demoBundle.game}
            initialState={demoBundle.state}
            initialEvents={demoBundle.events}
            demo
          />
        </div>
      </main>
      <PortalFooter />
    </>
  );
}
