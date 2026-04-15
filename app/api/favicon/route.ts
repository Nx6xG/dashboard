import { NextRequest, NextResponse } from "next/server";
import { Redis } from "@upstash/redis";

const CACHE_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const FETCH_TIMEOUT_MS = 5000;
const MAX_HTML_BYTES = 200_000;

let _redis: Redis | null = null;
function redis(): Redis | null {
  if (_redis) return _redis;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  _redis = new Redis({ url, token });
  return _redis;
}

function toAbsolute(url: string): URL | null {
  try {
    return new URL(url.startsWith("http") ? url : `https://${url}`);
  } catch {
    return null;
  }
}

type IconCandidate = { href: string; size: number; isSvg: boolean };

function parseIcons(html: string, base: URL): IconCandidate[] {
  const out: IconCandidate[] = [];
  const linkRe = /<link\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(html))) {
    const tag = m[0];
    const relMatch = tag.match(/\brel\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    if (!relMatch) continue;
    const rel = (relMatch[1] ?? relMatch[2] ?? relMatch[3] ?? "").toLowerCase();
    // skip apple-touch-icon and mask-icon; we want the tab icon
    if (rel.includes("apple-touch-icon")) continue;
    if (rel.includes("mask-icon")) continue;
    if (!/(^|\s)(shortcut\s+)?icon(\s|$)/.test(rel)) continue;

    const hrefMatch = tag.match(/\bhref\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    if (!hrefMatch) continue;
    const rawHref = hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? "";
    let href: string;
    try {
      href = new URL(rawHref, base).toString();
    } catch {
      continue;
    }

    const typeMatch = tag.match(/\btype\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    const typeVal = (typeMatch?.[1] ?? typeMatch?.[2] ?? typeMatch?.[3] ?? "").toLowerCase();
    const isSvg = typeVal.includes("svg") || href.toLowerCase().endsWith(".svg");

    const sizesMatch = tag.match(/\bsizes\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    const sizesVal = (sizesMatch?.[1] ?? sizesMatch?.[2] ?? sizesMatch?.[3] ?? "").toLowerCase();
    let size = 0;
    if (isSvg || sizesVal.includes("any")) {
      size = 9999;
    } else {
      const nums = sizesVal.match(/(\d+)\s*x\s*\d+/);
      if (nums) size = parseInt(nums[1], 10);
    }
    out.push({ href, size, isSvg });
  }
  return out;
}

function pickBest(cands: IconCandidate[]): string | null {
  if (cands.length === 0) return null;
  const svg = cands.find((c) => c.isSvg);
  if (svg) return svg.href;
  const score = (c: IconCandidate) => {
    if (c.size === 0) return 500; // unknown: mid
    if (c.size >= 32) return c.size - 32; // prefer 32, then larger
    return 100 + (32 - c.size); // small icons penalized
  };
  cands.sort((a, b) => score(a) - score(b));
  return cands[0].href;
}

async function fetchHtmlHead(url: URL): Promise<{ html: string; finalUrl: URL } | null> {
  try {
    const res = await fetch(url.toString(), {
      headers: {
        "user-agent":
          "Mozilla/5.0 (compatible; DashboardFaviconBot/1.0; +https://vercel.com)",
        accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok || !res.body) return null;
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.toLowerCase().includes("html")) return null;

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let html = "";
    let total = 0;
    while (total < MAX_HTML_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      html += decoder.decode(value, { stream: true });
      total += value.byteLength;
      if (html.includes("</head>")) break;
    }
    reader.cancel().catch(() => {});
    return { html, finalUrl: new URL(res.url) };
  } catch {
    return null;
  }
}

async function resolveFavicon(target: URL): Promise<string> {
  const fallback = `${target.origin}/favicon.ico`;
  const fetched = await fetchHtmlHead(target);
  if (!fetched) return fallback;
  const cands = parseIcons(fetched.html, fetched.finalUrl);
  const best = pickBest(cands);
  return best ?? `${fetched.finalUrl.origin}/favicon.ico`;
}

function redirectTo(url: string) {
  return new Response(null, {
    status: 302,
    headers: {
      location: url,
      "cache-control": "public, max-age=604800, stale-while-revalidate=86400",
    },
  });
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url");
  if (!raw) return NextResponse.json({ error: "missing url" }, { status: 400 });
  const target = toAbsolute(raw);
  if (!target) return NextResponse.json({ error: "invalid url" }, { status: 400 });

  const cacheKey = `favicon:${target.hostname}`;
  const r = redis();
  if (r) {
    try {
      const cached = await r.get<string>(cacheKey);
      if (cached) return redirectTo(cached);
    } catch {}
  }

  const resolved = await resolveFavicon(target);
  if (r) {
    try {
      await r.set(cacheKey, resolved, { ex: CACHE_TTL_SECONDS });
    } catch {}
  }
  return redirectTo(resolved);
}
