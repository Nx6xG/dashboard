import { NextRequest, NextResponse } from "next/server";
import { deleteLink, updateLink } from "@/lib/kv";
import { isAuthenticated } from "@/lib/auth";
import type { LinkCategory, LinkStatus } from "@/lib/types";

const CATEGORIES: LinkCategory[] = ["Website", "App", "Project", "Tool"];
const STATUSES: LinkStatus[] = ["active", "wip", "archived"];

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "invalid body" }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (typeof body.title === "string") patch.title = body.title.trim();
  if (typeof body.url === "string") patch.url = body.url.trim();
  if (typeof body.description === "string") patch.description = body.description.trim();
  if (CATEGORIES.includes(body.category)) patch.category = body.category;
  if (STATUSES.includes(body.status)) patch.status = body.status;
  if (typeof body.accent === "string") patch.accent = body.accent;
  if (typeof body.iconUrl === "string") patch.iconUrl = body.iconUrl.trim();
  if (typeof body.pinned === "boolean") patch.pinned = body.pinned;

  const link = await updateLink(id, patch);
  if (!link) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ link });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const ok = await deleteLink(id);
  if (!ok) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
