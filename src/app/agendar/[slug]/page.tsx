import { PublicBookingClient } from "@/components/PublicBookingClient";

export default async function AgendarPorSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <PublicBookingClient slug={slug} />;
}
