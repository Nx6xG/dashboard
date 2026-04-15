export function getDomain(url: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.startsWith("http") ? url : `https://${url}`);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function autoFaviconUrl(url: string): string | null {
  if (!getDomain(url)) return null;
  return `/api/favicon?url=${encodeURIComponent(url)}`;
}
