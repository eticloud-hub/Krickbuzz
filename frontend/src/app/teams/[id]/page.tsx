import { notFound } from "next/navigation";
import { catalogApi } from "@/lib/api/catalog";
import { TeamProfileClient } from "@/components/teams/TeamProfileClient";

export default async function TeamProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const team = await catalogApi.getTeamProfile(id);
  if (!team) notFound();

  const [matches, allPlayers, news] = await Promise.all([
    catalogApi.getTeamMatches(team.shortName),
    catalogApi.getPlayers(),
    catalogApi.getNews(),
  ]);

  const roster = allPlayers.filter((p) => team.playerIds.includes(p.id));

  return (
    <TeamProfileClient
      team={team}
      matches={matches}
      players={roster}
      news={news}
    />
  );
}
