export type LinkCategory = "Website" | "App" | "Project" | "Tool";
export type LinkStatus = "active" | "wip" | "archived";

export const STATUS_LABELS: Record<LinkStatus, string> = {
  active: "Aktiv",
  wip: "In Bearbeitung",
  archived: "Archiv",
};

export const STATUS_COLORS: Record<LinkStatus, string> = {
  active: "#10b981",
  wip: "#f59e0b",
  archived: "#64748b",
};

export type DashboardLink = {
  id: string;
  title: string;
  url: string;
  description?: string;
  category: LinkCategory;
  status?: LinkStatus;
  accent?: string;
  iconUrl?: string;
  pinned?: boolean;
  order?: number;
  createdAt: number;
};

export function getStatus(l: DashboardLink): LinkStatus {
  return l.status ?? "active";
}

export function compareLinks(a: DashboardLink, b: DashboardLink): number {
  if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
  const ao = a.order ?? Number.POSITIVE_INFINITY;
  const bo = b.order ?? Number.POSITIVE_INFINITY;
  if (ao !== bo) return ao - bo;
  return a.title.localeCompare(b.title);
}

export type LinkInput = Omit<DashboardLink, "id" | "createdAt"> & {
  id?: string;
};
