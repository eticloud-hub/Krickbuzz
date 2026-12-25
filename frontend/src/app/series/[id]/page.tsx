import { notFound } from "next/navigation";
import { catalogApi } from "@/lib/api/catalog";
import { SeriesDetailClient } from "@/components/series/SeriesDetailClient";

export default async function SeriesDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [series, teams] = await Promise.all([
    catalogApi.getSeriesDetail(id),
    catalogApi.getTeams(),
  ]);

  if (!series) notFound();

  return <SeriesDetailClient series={series} teams={teams} />;
}
