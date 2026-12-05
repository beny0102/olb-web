"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n-provider";
import { createPlayer } from "@/lib/admin-api";
import { playerPayload, type AdminPlayer } from "@/lib/admin";
import { Field, FormCard, FormMessage, Submit, type Message } from "../shared/primitives";
import { FORM_INPUT as INPUT } from "../shared/styles";
import { adminErrorText } from "../shared/admin-error";

export function PlayerForm({
  token,
  organizationId,
  onCreated,
}: {
  token: string;
  organizationId: string;
  onCreated: (player: AdminPlayer) => void;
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
      const player = await createPlayer(
        token,
        playerPayload(
          {
            firstName: String(data.get("firstName") ?? ""),
            lastName: String(data.get("lastName") ?? ""),
          },
          organizationId,
        ),
      );
      onCreated(player);
      setMessage({
        kind: "ok",
        text: t("admin.player.form.created", {
          firstName: player.firstName,
          lastName: player.lastName,
        }),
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
      testId="form-player"
      kicker={t("admin.form.step", { step: 5 })}
      title={t("admin.player.form.title")}
      description={t("admin.player.form.description")}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t("admin.player.form.firstName")} htmlFor="player-first-name">
            <input id="player-first-name" name="firstName" required maxLength={120} className={INPUT} placeholder={t("admin.player.form.firstNamePlaceholder")} />
          </Field>
          <Field label={t("admin.player.form.lastName")} htmlFor="player-last-name">
            <input id="player-last-name" name="lastName" required maxLength={120} className={INPUT} placeholder={t("admin.player.form.lastNamePlaceholder")} />
          </Field>
        </div>
        <FormMessage message={message} />
        <Submit pending={pending}>{t("admin.player.form.submit")}</Submit>
      </form>
    </FormCard>
  );
}
