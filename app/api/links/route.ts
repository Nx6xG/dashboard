import { NextRequest, NextResponse } from "next/server";
import { addLink, getAllLinks } from "@/lib/kv";
import { isAuthenticated } from "@/lib/auth";
import type { LinkCategory, LinkStatus } from "@/lib/types";

const CATEGORIES: LinkCategory[] = ["Website", "App", "Project", "Tool"];
const STATUSES: LinkStatus[] = ["active", "wip", "archived"];

export async function GET() {
  const links = await getAllLinks();
  return NextResponse.json({ links });
}

export async function POST(req: NextRequest) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  if (!body || typeof body.title !== "string") {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const category: LinkCategory = CATEGORIES.includes(body.category)
    ? body.category
    : "Project";
  const status: LinkStatus = STATUSES.includes(body.status) ? body.status : "active";
  const link = await addLink({
    title: body.title.trim(),
    url: typeof body.url === "string" ? body.url.trim() : "",
    description: typeof body.description === "string" ? body.description.trim() : undefined,
    category,
    status,
    accent: typeof body.accent === "string" ? body.accent : undefined,
    iconUrl: typeof body.iconUrl === "string" ? body.iconUrl.trim() : undefined,
    pinned: !!body.pinned,
  });
  return NextResponse.json({ link }, { status: 201 });
}
