import type { ReactNode } from "react";

export function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="font-label-caps text-label-caps uppercase text-band-muted">{label}</div>
      <div className="mt-1 break-words font-tabular-stats text-tabular-stats text-band-ink">
        {value}
      </div>
    </div>
  );
}

export function Card({
  testId,
  kicker,
  title,
  description,
  children,
}: {
  testId: string;
  kicker: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section data-testid={testId} className="min-w-0 border border-line-strong bg-raised">
      <div className="h-1 bg-band" />
      <div className="p-5 md:p-6">
        <span className="font-label-caps text-label-caps uppercase text-accent">{kicker}</span>
        <h2 className="mt-1 font-display text-headline-sm uppercase text-ink">{title}</h2>
        {description ? (
          <p className="mt-2 font-body text-body-sm text-ink-muted">{description}</p>
        ) : null}
        <div className="mt-4">{children}</div>
      </div>
    </section>
  );
}
