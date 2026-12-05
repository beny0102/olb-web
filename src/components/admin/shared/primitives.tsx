"use client";

import type { FormEvent, ReactNode } from "react";
import { useI18n } from "@/components/i18n-provider";
import { EMPTY, FORM_BUTTON, LABEL, SMALL_BUTTON, SMALL_DANGER } from "./styles";

export type Message = { kind: "ok" | "error"; text: string } | null;

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className={LABEL}>
        {label}
      </label>
      {children}
      {hint ? <span className="font-body text-body-sm text-ink-muted">{hint}</span> : null}
    </div>
  );
}

/** Catalog editors use a tighter vertical rhythm than the creation forms. */
export function CompactField({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className={LABEL}>
        {label}
      </label>
      {children}
    </div>
  );
}

/** User forms also reserve horizontal room for the error line. */
export function UserField({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={htmlFor} className={LABEL}>
        {label}
      </label>
      {children}
      {hint ? <span className="font-body text-body-sm text-ink-muted">{hint}</span> : null}
      {error ? (
        <p role="alert" className="font-body text-body-sm text-accent">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function FormMessage({ message }: { message: Message }) {
  if (!message) return null;
  return (
    <p
      role="status"
      aria-live="polite"
      className={
        message.kind === "ok"
          ? "border-l-4 border-band bg-surface-low px-3 py-2 font-body text-body-sm text-ink"
          : "border-l-4 border-accent bg-accent-soft px-3 py-2 font-body text-body-sm text-ink"
      }
    >
      {message.text}
    </p>
  );
}

export function FormCard({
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
    <section id={testId} data-testid={testId} className="border border-line-strong bg-raised">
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

export function CatalogCard({
  testId,
  title,
  description,
  message,
  children,
}: {
  testId: string;
  title: string;
  description: string;
  message: Message;
  children: ReactNode;
}) {
  return (
    <section
      id={testId}
      data-testid={testId}
      className="border border-line-strong bg-raised p-5 md:p-6"
    >
      <h2 className="font-display text-headline-sm uppercase text-ink">{title}</h2>
      <p className="mt-1 font-body text-body-sm text-ink-muted">{description}</p>
      {message ? (
        <div className="mt-4">
          <FormMessage message={message} />
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse">{children}</table>
    </div>
  );
}

export function Editor({
  onSubmit,
  onCancel,
  pending,
  children,
  submitLabel,
}: {
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onCancel: () => void;
  pending: boolean;
  children: ReactNode;
  submitLabel?: string;
}) {
  const { t } = useI18n();
  return (
    <form onSubmit={onSubmit} className="space-y-3 py-2">
      {children}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={SMALL_BUTTON}>
          {pending
            ? t("admin.common.saving")
            : submitLabel ?? t("admin.common.saveChanges")}
        </button>
        <button type="button" disabled={pending} className={SMALL_BUTTON} onClick={onCancel}>
          {t("admin.common.discard")}
        </button>
      </div>
    </form>
  );
}

export function Confirm({
  text,
  pending,
  label,
  onConfirm,
  onCancel,
}: {
  text: string;
  pending: boolean;
  label: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  return (
    <div role="alert" className="border-l-4 border-accent bg-accent-soft px-3 py-2">
      <p className="font-body text-body-sm text-ink">{text}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" disabled={pending} className={SMALL_DANGER} onClick={onConfirm}>
          {pending ? t("admin.common.deleting") : label}
        </button>
        <button type="button" disabled={pending} className={SMALL_BUTTON} onClick={onCancel}>
          {t("admin.common.no")}
        </button>
      </div>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className={EMPTY}>{children}</p>;
}

export function Submit({ pending, children }: { pending: boolean; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <button type="submit" disabled={pending} className={FORM_BUTTON}>
      {pending ? t("admin.common.saving") : children}
    </button>
  );
}
