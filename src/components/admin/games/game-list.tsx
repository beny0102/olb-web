"use client";

import { useI18n } from "@/components/i18n-provider";
import type { LeagueGame } from "@/lib/types";
import { Empty } from "../shared/primitives";
import { GameRow } from "./game-row";

export function GameList({
  token,
  games,
  onChanged,
}: {
  token: string;
  games: LeagueGame[];
  onChanged: () => void;
}) {
  const { t } = useI18n();

  return (
    <section
      id="list-games"
      data-testid="list-games"
      className="border border-line-strong bg-raised p-5 md:p-6 xl:col-span-2"
    >
      <h2 className="font-display text-headline-sm uppercase text-ink">
        {t("admin.games.title")}
      </h2>
      {games.length === 0 ? (
        <div className="mt-4">
          <Empty>{t("admin.games.empty")}</Empty>
        </div>
      ) : (
        <ul className="mt-4">
          {games.map((game) => (
            <GameRow key={game.id} token={token} game={game} onChanged={onChanged} />
          ))}
        </ul>
      )}
    </section>
  );
}
