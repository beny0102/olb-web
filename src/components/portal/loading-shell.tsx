import { PortalFooter } from "@/components/portal/footer";
import { PortalHeader } from "@/components/portal/header";
import { getT } from "@/lib/i18n/server";

/**
 * Shared route-level fallback for the portal segments that fetch before they
 * render. It keeps the header/footer chrome and reserves the content blocks so
 * the layout does not jump when the page arrives.
 */
export async function PortalLoadingShell() {
  const t = await getT();

  return (
    <>
      <PortalHeader />
      <main
        aria-busy="true"
        aria-live="polite"
        className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8"
      >
        <span className="sr-only">{t("common.loading")}</span>
        <div aria-hidden="true" className="animate-pulse">
          <div className="h-4 w-32 bg-line" />
          <div className="mt-4 h-10 w-2/3 max-w-xl bg-line" />
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[0, 1, 2].map((key) => (
              <div key={key} className="border border-line bg-raised p-4">
                <div className="h-4 w-24 bg-surface-low" />
                <div className="mt-4 h-16 w-2/3 bg-surface-low" />
                <div className="mt-4 h-3 w-full bg-surface-low" />
              </div>
            ))}
          </div>
          <div className="mt-8 border border-line bg-raised p-4">
            <div className="h-4 w-40 bg-surface-low" />
            <div className="mt-4 h-48 w-full bg-surface-low" />
          </div>
        </div>
      </main>
      <PortalFooter />
    </>
  );
}
