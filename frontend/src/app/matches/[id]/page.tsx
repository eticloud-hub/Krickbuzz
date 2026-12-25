import { MatchStoreProvider } from "@/lib/store/matchStore";
import { LiveMatchClient } from "@/components/matches/LiveMatchClient";

export default async function MatchDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <MatchStoreProvider initialMatchId={id}>
      <LiveMatchClient matchId={id} />
    </MatchStoreProvider>
  );
}
