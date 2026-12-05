import type { PlayActions } from "@/lib/scorer/use-score-actions";
import type { ScoreAdminActions } from "@/lib/scorer/use-score-admin-actions";

/** Every write the scoring screen exposes, combined for the view. */
export type ScoreActions = PlayActions & ScoreAdminActions;
