import { notFound } from "next/navigation";
import { catalogApi } from "@/lib/api/catalog";
import { PlayerProfileClient } from "@/components/players/PlayerProfileClient";

export default async function PlayerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [player, teams] = await Promise.all([
    catalogApi.getPlayerProfile(id),
    catalogApi.getTeams(),
  ]);

  if (!player) notFound();

  const featuredTeams = teams.filter((t) =>
    player.featuredTeamIds.includes(t.id)
  );

  return (
    <PlayerProfileClient player={player} featuredTeams={featuredTeams} />
  );
}
