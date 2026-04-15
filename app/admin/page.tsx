import { redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";
import { getAllLinks } from "@/lib/kv";
import { AdminPanel } from "@/components/AdminPanel";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAuthenticated())) redirect("/admin/login");
  const links = await getAllLinks();
  return <AdminPanel initialLinks={links} />;
}
