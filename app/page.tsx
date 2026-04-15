import { getAllLinks } from "@/lib/kv";
import { DashboardView } from "@/components/DashboardView";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const links = await getAllLinks();
  return <DashboardView links={links} />;
}
