"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { createTeam } from "@/lib/admin-api";
import { teamPayload, type AdminTeam } from "@/lib/admin";
import { Field, FormCard, FormMessage, Submit, type Message } from "../shared/primitives";
import { FORM_INPUT as INPUT } from "../shared/styles";
import { adminErrorText } from "../shared/admin-error";

export function TeamForm({
  token,
  organizationId,
  onCreated,
}: {
  token: string;
  organizationId: string;
  onCreated: (team: AdminTeam) => void;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage(null);
    try {
      const team = await createTeam(
        token,
        teamPayload(
          {
            name: String(data.get("name") ?? ""),
            slug: String(data.get("slug") ?? ""),
            abbreviation: String(data.get("abbreviation") ?? ""),
          },
          organizationId,
        ),
      );
      onCreated(team);
      setMessage({ kind: "ok", text: t("admin.team.form.created", { name: team.name }) });
      form.reset();
    } catch (error) {
      setMessage({ kind: "error", text: adminErrorText(error, t) });
    } finally {
      setPending(false);
    }
  }

  return (
    <FormCard
      testId="form-team"
      kicker={t("admin.form.step", { step: 3 })}
      title={t("admin.team.form.title")}
      description={t("admin.team.form.description")}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={t("admin.team.form.name")} htmlFor="team-name">
          <input id="team-name" name="name" required maxLength={120} className={INPUT} placeholder={t("admin.team.form.namePlaceholder")} />
        </Field>
        <Field label={t("admin.team.form.slug")} htmlFor="team-slug" hint={t("admin.team.form.slugHint")}>
          <input id="team-slug" name="slug" required maxLength={80} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className={INPUT} placeholder="halcones" />
        </Field>
        <Field label={t("admin.team.form.abbreviation")} htmlFor="team-abbreviation" hint={t("admin.team.form.abbreviationHint")}>
          <input id="team-abbreviation" name="abbreviation" maxLength={16} className={INPUT} placeholder="HAL" />
        </Field>
        <FormMessage message={message} />
        <Submit pending={pending}>{t("admin.team.form.submit")}</Submit>
      </form>
    </FormCard>
  );
}
