import type { Metadata } from "next";
import localFont from "next/font/local";
import { I18nProvider } from "@/components/i18n-provider";
import { getI18n } from "@/lib/i18n/server";
import { LOCALE_TAG } from "@/lib/i18n/config";
import "@/theme/tokens.css";
import "@/theme/leagues/metropolitana.css";
import "@/theme/teams.css";
import "./globals.css";

const barlow = localFont({
  src: [
    { path: "./fonts/barlow-condensed-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/barlow-condensed-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/barlow-condensed-800.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-barlow",
  display: "swap",
});

const hanken = localFont({
  src: [
    { path: "./fonts/hanken-grotesk-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/hanken-grotesk-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/hanken-grotesk-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-hanken",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  const appName = t("common.appName");
  return {
    title: {
      default: appName,
      template: t("common.metadata.titleTemplate"),
    },
    description: t("common.metadata.description"),
    applicationName: appName,
    openGraph: {
      title: appName,
      description: t("common.metadata.ogDescription"),
      siteName: appName,
      locale: LOCALE_TAG[locale],
      type: "website",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { locale } = await getI18n();

  return (
    <html lang={locale} className={`${barlow.variable} ${hanken.variable}`}>
      <body>
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
