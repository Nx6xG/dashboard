"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  compareLinks,
  getStatus,
  STATUS_COLORS,
  STATUS_LABELS,
  type DashboardLink,
  type LinkCategory,
  type LinkStatus,
} from "@/lib/types";
import { autoFaviconUrl } from "@/lib/favicon";

const CATEGORIES: (LinkCategory | "Alle")[] = ["Alle", "Website", "App", "Project", "Tool"];
const STATUS_FILTERS: ("Alle" | LinkStatus)[] = ["Alle", "active", "wip", "archived"];

export function DashboardView({ links }: { links: DashboardLink[] }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<(typeof CATEGORIES)[number]>("Alle");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("Alle");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return links
      .filter((l) => (active === "Alle" ? true : l.category === active))
      .filter((l) =>
        statusFilter === "Alle" ? true : getStatus(l) === statusFilter,
      )
      .filter((l) =>
        !q
          ? true
          : l.title.toLowerCase().includes(q) ||
            l.description?.toLowerCase().includes(q) ||
            l.url.toLowerCase().includes(q),
      )
      .sort(compareLinks);
  }, [links, query, active, statusFilter]);

  return (
    <main className="relative mx-auto max-w-6xl px-6 pb-24 pt-16 sm:pt-24">
      <Header />

      <section className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <SearchIcon />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Suchen…"
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-3 pl-11 pr-4 text-sm text-white placeholder:text-white/40 outline-none transition focus:border-white/25 focus:bg-white/[0.06]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setActive(c)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                active === c
                  ? "border-white/30 bg-white text-black"
                  : "border-white/10 bg-white/[0.03] text-white/70 hover:border-white/20 hover:text-white"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-2 flex justify-end">
        <div className="inline-flex overflow-hidden rounded-full border border-white/10 bg-white/[0.02] p-0.5">
          {STATUS_FILTERS.map((s) => {
            const isActive = statusFilter === s;
            const label =
              s === "Alle" ? "Alle" : s === "wip" ? "WIP" : STATUS_LABELS[s];
            const dotColor = s === "Alle" ? null : STATUS_COLORS[s];
            return (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium transition ${
                  isActive
                    ? "bg-white/10 text-white"
                    : "text-white/45 hover:text-white/80"
                }`}
              >
                {dotColor && (
                  <span
                    className="inline-block h-1.5 w-1.5 rounded-full"
                    style={{ background: dotColor }}
                  />
                )}
                {label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((l, i) => (
          <LinkCard key={l.id} link={l} index={i} />
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full rounded-xl border border-white/5 bg-white/[0.02] p-10 text-center text-sm text-white/50">
            Keine Ergebnisse.
          </div>
        )}
      </section>

      <footer className="mt-20 flex items-center justify-between text-xs text-white/40">
        <span>{links.length} Einträge</span>
        <Link href="/admin" className="transition hover:text-white/80">
          Admin →
        </Link>
      </footer>
    </main>
  );
}

function Header() {
  return (
    <header className="animate-fade-up">
      <h1 className="text-5xl font-semibold tracking-tight text-white sm:text-6xl">
        <span className="bg-gradient-to-br from-white via-white to-white/40 bg-clip-text text-transparent">
          Nicos Dashboard
        </span>
      </h1>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/60">
        Ein Ort für alle Seiten, Apps und Projekte — zum Teilen, Öffnen und
        Wiederfinden.
      </p>
    </header>
  );
}

function LinkCard({ link, index }: { link: DashboardLink; index: number }) {
  const hasUrl = !!link.url && link.url !== "#";
  const accent = link.accent ?? "#a78bfa";
  const status = getStatus(link);
  const statusColor = STATUS_COLORS[status];
  const content = (
    <article
      className={`group card-surface relative flex h-full flex-col gap-3 overflow-hidden rounded-2xl p-5 pl-6 transition-all duration-300 hover:-translate-y-0.5 ${
        status === "archived" ? "opacity-55 grayscale-[0.25] hover:opacity-90" : ""
      }`}
      style={
        {
          animationDelay: `${Math.min(index, 12) * 40}ms`,
          "--accent": accent,
          boxShadow: "0 0 0 0 transparent",
        } as React.CSSProperties
      }
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = `0 24px 60px -28px ${accent}, 0 0 0 1px ${accent}30 inset`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = "0 0 0 0 transparent";
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-4 left-0 w-[3px] rounded-r-full transition-all duration-300 group-hover:inset-y-2 group-hover:w-1"
        style={{
          background: `linear-gradient(180deg, ${accent}, ${accent}40)`,
          boxShadow: `0 0 18px ${accent}60`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(400px 180px at 0% 0%, ${accent}18, transparent 60%)`,
        }}
      />

      <div className="relative flex items-start gap-3">
        <IconBadge link={link} accent={accent} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-[15px] font-medium text-white">
              {link.title}
            </h3>
            {link.pinned && (
              <span
                className="text-[10px] uppercase tracking-wider"
                style={{ color: accent }}
              >
                pinned
              </span>
            )}
          </div>
          {link.description && (
            <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-white/55">
              {link.description}
            </p>
          )}
        </div>
        <ArrowIcon hidden={!hasUrl} accent={accent} />
      </div>

      {status !== "active" && (
        <span
          title={STATUS_LABELS[status]}
          aria-label={STATUS_LABELS[status]}
          className="absolute right-3 top-3 z-10 flex items-center"
        >
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              status === "wip" ? "animate-pulse" : ""
            }`}
            style={{
              background: statusColor,
              boxShadow: `0 0 10px ${statusColor}90`,
            }}
          />
        </span>
      )}

      <div className="relative mt-auto flex items-center justify-between gap-2 pt-2">
        <span
          className="rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider transition-colors"
          style={{
            background: `${accent}14`,
            borderColor: `${accent}40`,
            color: accent,
          }}
        >
          {link.category}
        </span>
        {hasUrl ? (
          <span className="truncate text-[11px] text-white/40">
            {prettyDomain(link.url)}
          </span>
        ) : (
          <span className="text-[11px] uppercase tracking-wider text-amber-400/70">
            bald
          </span>
        )}
      </div>
    </article>
  );

  if (!hasUrl) {
    return <div className="animate-fade-up">{content}</div>;
  }
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className="animate-fade-up focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950 rounded-2xl"
    >
      {content}
    </a>
  );
}

function IconBadge({ link, accent }: { link: DashboardLink; accent: string }) {
  const source = link.iconUrl?.trim() || autoFaviconUrl(link.url) || null;
  const [failed, setFailed] = useState(false);
  const showImage = !!source && !failed;

  return (
    <div
      className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl text-base font-semibold text-black"
      style={{
        background: showImage
          ? "rgba(255,255,255,0.04)"
          : `linear-gradient(135deg, ${accent}, ${accent}99)`,
        boxShadow: `0 8px 24px -12px ${accent}80`,
        border: showImage ? `1px solid ${accent}33` : undefined,
      }}
    >
      {showImage ? (
        <img
          src={source!}
          alt=""
          className="h-7 w-7 object-contain"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span>{link.title.trim().charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}

function prettyDomain(url: string): string {
  try {
    const u = new URL(url.startsWith("http") ? url : `https://${url}`);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function ArrowIcon({ hidden, accent }: { hidden?: boolean; accent: string }) {
  return (
    <svg
      className={`h-5 w-5 shrink-0 text-white/30 transition-all duration-300 group-hover:translate-x-0.5 ${
        hidden ? "opacity-0" : "opacity-100"
      }`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      data-accent-hover
      style={{ ["--accent" as string]: accent } as React.CSSProperties}
    >
      <path d="M7 17L17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}
