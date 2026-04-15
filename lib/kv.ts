import { Redis } from "@upstash/redis";
import type { DashboardLink, LinkInput } from "./types";
import { seedLinks } from "./seed";

const KEY = "dashboard:links";

let _redis: Redis | null = null;
function redis(): Redis {
  if (_redis) return _redis;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error(
      "Missing Redis env vars. Set KV_REST_API_URL / KV_REST_API_TOKEN (Vercel Marketplace → Upstash).",
    );
  }
  _redis = new Redis({ url, token });
  return _redis;
}

export async function getAllLinks(): Promise<DashboardLink[]> {
  const existing = await redis().get<DashboardLink[]>(KEY);
  if (existing && existing.length > 0) return existing;

  const seeded: DashboardLink[] = seedLinks.map((link, i) => ({
    ...link,
    id: crypto.randomUUID(),
    createdAt: Date.now() - (seedLinks.length - i),
  }));
  await redis().set(KEY, seeded);
  return seeded;
}

export async function saveLinks(links: DashboardLink[]): Promise<void> {
  await redis().set(KEY, links);
}

export async function addLink(input: LinkInput): Promise<DashboardLink> {
  const links = await getAllLinks();
  const minOrder = links.reduce(
    (m, l) => (typeof l.order === "number" && l.order < m ? l.order : m),
    0,
  );
  const link: DashboardLink = {
    id: crypto.randomUUID(),
    title: input.title,
    url: input.url,
    description: input.description,
    category: input.category,
    status: input.status ?? "active",
    accent: input.accent,
    iconUrl: input.iconUrl,
    pinned: input.pinned ?? false,
    order: minOrder - 100,
    createdAt: Date.now(),
  };
  await saveLinks([link, ...links]);
  return link;
}

export async function reorderLinks(ids: string[]): Promise<DashboardLink[]> {
  const links = await getAllLinks();
  const byId = new Map(links.map((l) => [l.id, l]));
  ids.forEach((id, i) => {
    const l = byId.get(id);
    if (l) l.order = i * 100;
  });
  await saveLinks(links);
  return links;
}

export async function updateLink(
  id: string,
  patch: Partial<LinkInput>,
): Promise<DashboardLink | null> {
  const links = await getAllLinks();
  const idx = links.findIndex((l) => l.id === id);
  if (idx === -1) return null;
  const updated: DashboardLink = { ...links[idx], ...patch, id };
  links[idx] = updated;
  await saveLinks(links);
  return updated;
}

export async function deleteLink(id: string): Promise<boolean> {
  const links = await getAllLinks();
  const next = links.filter((l) => l.id !== id);
  if (next.length === links.length) return false;
  await saveLinks(next);
  return true;
}
