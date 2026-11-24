import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <p className="font-label-caps text-label-caps uppercase text-accent">404</p>
      <h1 className="mt-3 font-display text-headline-md uppercase text-ink sm:text-headline-lg">
        {t("portal.notFound.pageTitle")}
      </h1>
      <p className="mt-3 font-body text-body-md text-ink-muted">
        {t("portal.notFound.pageBody")}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link
          href="/"
          className="inline-flex items-center border-b-2 border-transparent bg-band px-4 py-2 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band-ink transition-colors hover:border-accent"
        >
          {t("portal.common.backHome")}
        </Link>
        <Link
          href="/demo"
          className="inline-flex items-center border border-line-strong px-4 py-2 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-surface-low"
        >
          {t("portal.notFound.demo")}
        </Link>
      </div>
    </div>
  );
}
