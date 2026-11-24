import Link from "next/link";
import type { LeagueSeason } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";

export async function SeasonSwitcher({
  seasons,
  activeId,
  basePath = "/",
}: {
  seasons: readonly LeagueSeason[];
  activeId: string | null;
  /** Page that owns the season query, e.g. `/stats`. */
  basePath?: string;
}) {
  if (seasons.length === 0) return null;
  const { t } = await getI18n();
  const target = basePath === "/" ? "/" : basePath.replace(/\/$/, "");

  return (
    <section aria-label={t("portal.season.aria")} className="border-b border-line bg-surface-low">
      <div className="mx-auto flex w-full max-w-[1440px] items-center gap-3 overflow-x-auto px-4 py-2 md:px-8">
        <span className="shrink-0 font-label-caps text-label-caps uppercase text-accent">
          {t("portal.season.label")}
        </span>
        <span aria-hidden="true" className="h-4 w-px shrink-0 bg-line-strong" />
        <div role="list" className="flex items-center gap-1">
          {seasons.map((season) => {
            const active = season.id === activeId;
            return (
              <Link
                key={season.id}
                href={`${target}?season=${encodeURIComponent(season.id)}`}
                role="listitem"
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "bg-band px-2 py-1 font-label-caps text-label-caps uppercase text-band-ink"
                    : "border border-transparent px-2 py-1 font-label-caps text-label-caps uppercase text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
                }
              >
                {season.name}
                {season.status === "active" ? t("portal.season.activeSuffix") : ""}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
