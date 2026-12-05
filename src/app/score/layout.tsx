import type { Metadata, Viewport } from "next";
import { AuthProvider } from "@/components/scorer/auth-provider";
import { ScoreOfflineNotice } from "@/components/score/offline-notice";
import { ScorePwaRegister } from "@/components/score/pwa-register";
import { getI18n } from "@/lib/i18n/server";
import { SCORE_MANIFEST_PATH } from "@/lib/score";
import { THEME_COLORS } from "@/theme/palette";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: {
      default: t("scorer.meta.title"),
      template: t("scorer.meta.titleTemplate"),
    },
    description: t("scorer.meta.description"),
    applicationName: t("scorer.meta.applicationName"),
    manifest: SCORE_MANIFEST_PATH,
  };
}

export const viewport: Viewport = {
  themeColor: THEME_COLORS.band,
};

/**
 * Scorer routes keep their own chrome (ScorerShell) and never render the
 * portal header or footer. The auth provider and the PWA worker only mount
 * inside `/score`.
 */
export default function ScoreLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div data-league="metropolitana" className="portal-shell min-h-dvh font-body">
      <ScoreOfflineNotice />
      <AuthProvider>{children}</AuthProvider>
      <ScorePwaRegister />
    </div>
  );
}
