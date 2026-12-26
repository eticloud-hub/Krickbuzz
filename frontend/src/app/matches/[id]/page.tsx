import { MatchStoreProvider } from "@/lib/store/matchStore";
import { LiveMatchClient } from "@/components/matches/LiveMatchClient";

export default async function MatchDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;

  return (
    <MatchStoreProvider initialMatchId={id}>
      <LiveMatchClient matchId={id} initialTab={tab} />
    </MatchStoreProvider>
  );
}
