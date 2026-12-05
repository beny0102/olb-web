import { CONTRACT_VERSION } from "@/lib/league";
import { formatTime } from "@/lib/format";
import type { ReadinessRecord } from "@/lib/api";
import { LOCALE_TAG } from "@/lib/i18n/config";
import type { Translate } from "@/lib/i18n/types";
import { getI18n } from "@/lib/i18n/server";

/** Readiness comes from `/health/ready`; a degraded realtime feed is not offline. */
function readinessLabel(readiness: ReadinessRecord, t: Translate): string {
  return readiness.status === "ok"
    ? t("portal.statusBar.ready")
    : t("portal.statusBar.unavailable");
}

export async function PortalStatusBar({
  gameCount,
  fetchedAt,
  health,
}: {
  gameCount: number;
  fetchedAt: string;
  health: ReadinessRecord | null;
}) {
  const { locale, t } = await getI18n();

  return (
    <section
      aria-label={t("portal.statusBar.aria")}
      className="border-b-2 border-accent bg-band text-band-ink"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-4 py-2 md:flex-row md:items-center md:justify-between md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex shrink-0 items-center gap-1.5 bg-accent px-2 py-1 font-label-caps text-label-caps uppercase text-band-ink">
            <span className="size-1.5 bg-band-ink" />
            {t("portal.statusBar.direction")}
          </span>
          <p className="min-w-0 font-body text-body-sm text-band-muted">
            <span className="font-bold uppercase text-band-ink">
              {t("portal.statusBar.record")}
            </span>{" "}
            · {gameCount} {gameCount === 1 ? t("portal.statusBar.gameOne") : t("portal.statusBar.gameOther")}{" "}
            · {t("portal.statusBar.contract", { version: CONTRACT_VERSION })} ·{" "}
            {t("portal.statusBar.updated", { time: formatTime(fetchedAt, LOCALE_TAG[locale]) })}
          </p>
        </div>
        <span className="shrink-0 font-label-caps text-label-caps uppercase text-gold">
          {t("portal.statusBar.source")}
          {health ? ` · ${readinessLabel(health, t)}` : ""}
        </span>
      </div>
    </section>
  );
}
