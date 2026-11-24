import type { Translate } from "@/lib/i18n/types";
import type { ProposalPayload } from "./api";
import { localized } from "./messages";

const PITCH_LABELS: Record<Extract<ProposalPayload, { kind: "pitch" }>["call"], string> = {
  B: "Bola",
  C: "Strike",
  S: "Strike",
  F: "Foul",
  T: "Foul tip",
};

const OUTCOME_LABELS: Record<Extract<ProposalPayload, { kind: "outcome" }>["code"], string> = {
  out: "Out",
  "1B": "1B",
  "2B": "2B",
  "3B": "3B",
  HR: "HR",
  E: "Error",
  FC: "FC",
};

/** The label the inbox shows for a proposal. */
export function proposalLabel(
  payload: ProposalPayload,
  t?: Translate,
): string {
  return payload.kind === "pitch"
    ? localized(t, `scorer.proposal.pitch.${payload.call}`, PITCH_LABELS[payload.call])
    : localized(t, `scorer.proposal.outcome.${payload.code}`, OUTCOME_LABELS[payload.code]);
}
