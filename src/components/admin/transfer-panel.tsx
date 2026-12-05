"use client";

import { useI18n } from "@/components/i18n-provider";
import type { LeagueSeason } from "@/lib/types";
import { TransferExportPanel } from "./transfer/export-panel";
import { TransferImportPanel } from "./transfer/import-panel";

export function TransferPanel({
  token,
  organizationSlug,
  seasons,
  selectedSeasonId,
  canExportIdentified,
  onImported,
}: {
  token: string;
  organizationSlug: string;
  seasons: LeagueSeason[];
  selectedSeasonId: string | null;
  canExportIdentified: boolean;
  onImported: () => Promise<void> | void;
}) {
  const { t } = useI18n();

  return (
    <section
      data-testid="transfer-panel"
      className="border border-line-strong bg-raised"
    >
      <div className="h-1 bg-band" />
      <div className="p-5 md:p-6">
        <span className="font-label-caps text-label-caps uppercase text-accent">
          {t("admin.transfer.kicker")}
        </span>
        <h2 className="mt-1 font-display text-headline-sm uppercase text-ink">
          {t("admin.transfer.title")}
        </h2>
        <p className="mt-2 max-w-3xl font-body text-body-sm text-ink-muted">
          {t("admin.transfer.description")}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-6 xl:grid-cols-2">
          <TransferExportPanel
            token={token}
            seasons={seasons}
            selectedSeasonId={selectedSeasonId}
            canExportIdentified={canExportIdentified}
          />
          <TransferImportPanel
            token={token}
            organizationSlug={organizationSlug}
            onImported={onImported}
          />
        </div>
      </div>
    </section>
  );
}
