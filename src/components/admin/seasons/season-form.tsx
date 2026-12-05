"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { createSeason } from "@/lib/admin-api";
import { seasonPayload } from "@/lib/admin";
import type { LeagueSeason } from "@/lib/types";
import { FormCard, Field, FormMessage, Submit, type Message } from "../shared/primitives";
import { FORM_INPUT as INPUT } from "../shared/styles";
import { adminErrorText } from "../shared/admin-error";

export function SeasonForm({
  token,
  organizationId,
  onCreated,
}: {
  token: string;
  organizationId: string;
  onCreated: (season: LeagueSeason) => void;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const year = new Date().getFullYear() + 1;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage(null);
    try {
      const season = await createSeason(
        token,
        seasonPayload(
          {
            name: String(data.get("name") ?? ""),
            year: String(data.get("year") ?? ""),
            status: data.get("status") === "archived" ? "archived" : "active",
          },
          organizationId,
        ),
      );
      onCreated(season);
      setMessage({
        kind: "ok",
        text: t("admin.season.form.created", { year: season.year }),
      });
      form.reset();
    } catch (error) {
      setMessage({ kind: "error", text: adminErrorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <FormCard
      testId="form-season"
      kicker={t("admin.form.step", { step: 1 })}
      title={t("admin.season.form.title")}
      description={t("admin.season.form.description")}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={t("admin.season.form.name")} htmlFor="season-name">
          <input id="season-name" name="name" required maxLength={120} className={INPUT} placeholder={t("admin.season.form.namePlaceholder")} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t("admin.season.form.year")} htmlFor="season-year">
            <input
              id="season-year"
              name="year"
              type="number"
              min={1900}
              max={9999}
              required
              defaultValue={year}
              className={INPUT}
            />
          </Field>
          <Field label={t("admin.season.form.status")} htmlFor="season-status">
            <select id="season-status" name="status" defaultValue="active" className={INPUT}>
              <option value="active">{t("admin.season.status.active")}</option>
              <option value="archived">{t("admin.season.status.archived")}</option>
            </select>
          </Field>
        </div>
        <FormMessage message={message} />
        <Submit pending={pending}>{t("admin.season.form.submit")}</Submit>
      </form>
    </FormCard>
  );
}
