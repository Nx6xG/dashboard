import { NextRequest, NextResponse } from "next/server";
import { reorderLinks } from "@/lib/kv";
import { isAuthenticated } from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const ids = body?.ids;
  if (!Array.isArray(ids) || !ids.every((x) => typeof x === "string")) {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const links = await reorderLinks(ids);
  return NextResponse.json({ links });
}
