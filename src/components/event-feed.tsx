"use client";

import { useI18n } from "@/components/i18n-provider";
import { eventDetail, eventTitle, formatTime } from "@/lib/format";
import { LOCALE_TAG } from "@/lib/i18n/config";
import type { Event } from "@/lib/types";

export function EventFeed({ events }: { events: Event[] }) {
  const { locale, t } = useI18n();
  const localeTag = LOCALE_TAG[locale];
  const recent = [...events].sort((a, b) => b.seq - a.seq).slice(0, 24);

  return (
    <section
      className="border border-line-strong bg-raised"
      aria-label={t("portal.feed.label")}
    >
      <header className="flex items-center justify-between border-b border-line px-5 py-3">
        <h2 className="font-label-caps text-label-caps uppercase text-ink">
          {t("portal.feed.title")}
        </h2>
        <span className="font-label-caps text-label-caps uppercase text-ink-muted">
          {t(
            events.length === 1 ? "portal.feed.countOne" : "portal.feed.countOther",
            { count: events.length },
          )}
        </span>
      </header>

      {recent.length === 0 ? (
        <p className="px-5 py-6 font-body text-body-sm text-ink-muted">
          {t("portal.feed.empty")}
        </p>
      ) : (
        <ol className="max-h-[26rem] divide-y divide-line overflow-y-auto">
          {recent.map((event) => {
            const detail = eventDetail(event, t);
            return (
              <li key={event.id} className="flex items-start gap-3 px-5 py-3">
                <span className="mt-0.5 w-9 shrink-0 font-mono text-[11px] text-ink-muted">
                  #{event.seq}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-title-md uppercase text-ink">
                    {eventTitle(event, t)}
                  </p>
                  {detail ? (
                    <p className="mt-0.5 truncate font-body text-body-sm text-ink-muted">{detail}</p>
                  ) : null}
                </div>
                <time
                  className="shrink-0 font-label-caps text-label-caps uppercase text-ink-muted"
                  dateTime={event.occurredAt}
                >
                  {formatTime(event.occurredAt, localeTag)}
                </time>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
