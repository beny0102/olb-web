import Link from "next/link";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { CONTRACT_VERSION } from "@/lib/league";
import { getI18n } from "@/lib/i18n/server";

const NAV = [
  { href: "/", key: "portal.nav.home", match: "/" },
  { href: "#jornada", key: "portal.nav.games", match: "#jornada" },
  { href: "/stats", key: "portal.nav.stats", match: "/stats" },
  { href: "/demo", key: "portal.nav.demo", match: "/demo" },
  { href: "/admin", key: "portal.nav.admin", match: "/admin" },
  { href: "/score", key: "portal.nav.score", match: "/score" },
] as const;

function Shield() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
      <path d="M12 2 4 5v6c0 5.2 3.4 9.1 8 11 4.6-1.9 8-5.8 8-11V5l-8-3Zm0 3.1 5 1.9V11c0 3.6-2.1 6.6-5 8.1-2.9-1.5-5-4.5-5-8.1V6.9l5-1.8Z" />
    </svg>
  );
}

function NavLinks({
  active,
  className,
  labels,
  navLabel,
  whitepaper,
}: {
  active: "portada" | "stats" | "admin" | "score" | null;
  className: string;
  labels: Record<(typeof NAV)[number]["key"], string>;
  navLabel: string;
  whitepaper: string;
}) {
  return (
    <nav aria-label={navLabel} data-portal-nav className={className}>
      {NAV.map((item) => {
        const isActive =
          (item.match === "/" && active === "portada") ||
          (item.match === "/stats" && active === "stats") ||
          (item.match === "/admin" && active === "admin") ||
          (item.match === "/score" && active === "score");
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={
              isActive
                ? "bg-band px-3 py-2 font-label-caps text-label-caps uppercase text-band-ink"
                : "px-3 py-2 font-label-caps text-label-caps uppercase text-ink-muted transition-colors hover:bg-surface-low hover:text-ink"
            }
          >
            {labels[item.key]}
          </Link>
        );
      })}
      <a
        href="https://github.com/beny0102/olb"
        rel="noreferrer"
        target="_blank"
        className="px-3 py-2 font-label-caps text-label-caps uppercase text-ink-muted transition-colors hover:bg-surface-low hover:text-ink"
      >
        {whitepaper}
      </a>
    </nav>
  );
}

export async function PortalHeader({
  active = "portada",
}: {
  active?: "portada" | "stats" | "admin" | "score" | null;
}) {
  const { t } = await getI18n();
  const labels = {
    "portal.nav.home": t("portal.nav.home"),
    "portal.nav.games": t("portal.nav.games"),
    "portal.nav.stats": t("portal.nav.stats"),
    "portal.nav.demo": t("portal.nav.demo"),
    "portal.nav.admin": t("portal.nav.admin"),
    "portal.nav.score": t("portal.nav.score"),
  };
  const navLabel = t("portal.nav.label");
  const whitepaper = t("portal.nav.whitepaper");

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface">
      <div className="mx-auto w-full max-w-[1440px] px-4 md:px-8">
        <div className="flex h-16 items-center justify-between gap-6">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-3"
            aria-label={t("portal.header.homeLabel")}
          >
            <span className="grid size-10 shrink-0 place-items-center bg-band text-gold">
              <Shield />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-headline-sm uppercase text-ink">
                {t("common.leagueName")}
              </span>
              <span className="mt-1 block truncate font-label-caps text-label-caps uppercase text-ink-muted">
                {t("portal.header.tagline")}
              </span>
            </span>
          </Link>

          <NavLinks
            active={active}
            className="hidden items-center gap-1 lg:flex"
            labels={labels}
            navLabel={navLabel}
            whitepaper={whitepaper}
          />

          <div className="hidden shrink-0 items-center gap-3 md:flex">
            <LocaleSwitcher className="shrink-0" />
            {/* The contract badge and open-record status are secondary; below
                2xl they squeeze the league name into an ellipsis. */}
            <div className="hidden items-center gap-3 2xl:flex">
              <a
                href="https://github.com/beny0102/olb-contract"
                rel="noreferrer"
                target="_blank"
                className="inline-flex items-center border-b-2 border-transparent bg-band px-4 py-2 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band-ink transition-colors hover:border-accent"
              >
                {t("portal.header.contract", { version: CONTRACT_VERSION })}
              </a>
              <span className="inline-flex items-center gap-1.5 border border-line-strong px-2 py-1 font-label-caps text-label-caps uppercase text-ink">
                <span className="size-1.5 bg-accent" />
                {t("portal.header.openRecord")}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pb-2 lg:hidden">
          <NavLinks
            active={active}
            className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
            labels={labels}
            navLabel={navLabel}
            whitepaper={whitepaper}
          />
          <LocaleSwitcher className="shrink-0" />
        </div>
      </div>
    </header>
  );
}
