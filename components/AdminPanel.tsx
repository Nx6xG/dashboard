"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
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

const CATEGORIES: LinkCategory[] = ["Website", "App", "Project", "Tool"];
const STATUSES: LinkStatus[] = ["active", "wip", "archived"];
const PRESET_COLORS = [
  "#a78bfa", "#f472b6", "#60a5fa", "#34d399",
  "#fbbf24", "#fb7185", "#38bdf8", "#c084fc",
  "#4ade80", "#f59e0b", "#ef4444", "#22d3ee",
];

type Draft = {
  title: string;
  url: string;
  description: string;
  category: LinkCategory;
  status: LinkStatus;
  accent: string;
  iconUrl: string;
  pinned: boolean;
};

const emptyDraft: Draft = {
  title: "",
  url: "",
  description: "",
  category: "Website",
  status: "active",
  accent: "#a78bfa",
  iconUrl: "",
  pinned: false,
};

export function AdminPanel({ initialLinks }: { initialLinks: DashboardLink[] }) {
  const router = useRouter();
  const [links, setLinks] = useState(initialLinks);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");

  const sorted = [...links].sort(compareLinks);
  const filtered = sorted.filter((l) =>
    !query
      ? true
      : l.title.toLowerCase().includes(query.toLowerCase()) ||
        l.url.toLowerCase().includes(query.toLowerCase()),
  );

  function startCreate() {
    setEditingId(null);
    setDraft(emptyDraft);
    setCreating(true);
  }
  function startEdit(link: DashboardLink) {
    setCreating(false);
    setEditingId(link.id);
    setDraft({
      title: link.title,
      url: link.url,
      description: link.description ?? "",
      category: link.category,
      status: getStatus(link),
      accent: link.accent ?? "#a78bfa",
      iconUrl: link.iconUrl ?? "",
      pinned: !!link.pinned,
    });
  }
  function cancel() {
    setCreating(false);
    setEditingId(null);
    setDraft(emptyDraft);
  }

  async function save() {
    if (!draft.title.trim()) return;
    setBusy(true);
    try {
      if (editingId) {
        const res = await fetch(`/api/links/${editingId}`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(draft),
        });
        if (!res.ok) throw new Error("save failed");
        const { link } = (await res.json()) as { link: DashboardLink };
        setLinks((prev) => prev.map((l) => (l.id === link.id ? link : l)));
      } else {
        const res = await fetch(`/api/links`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(draft),
        });
        if (!res.ok) throw new Error("create failed");
        const { link } = (await res.json()) as { link: DashboardLink };
        setLinks((prev) => [link, ...prev]);
      }
      cancel();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Diesen Eintrag wirklich löschen?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/links/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("delete failed");
      setLinks((prev) => prev.filter((l) => l.id !== id));
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function persistOrder(list: DashboardLink[]) {
    const ids = list.map((l) => l.id);
    try {
      const res = await fetch("/api/links/reorder", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) return;
      const { links: fresh } = (await res.json()) as { links: DashboardLink[] };
      setLinks(fresh);
      router.refresh();
    } catch {}
  }

  function handleDragEnd(group: "pinned" | "unpinned") {
    return (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const list = [...links].sort(compareLinks);
      const groupItems = list.filter((l) => (group === "pinned" ? l.pinned : !l.pinned));
      const oldIdx = groupItems.findIndex((l) => l.id === active.id);
      const newIdx = groupItems.findIndex((l) => l.id === over.id);
      if (oldIdx === -1 || newIdx === -1) return;
      const reorderedGroup = arrayMove(groupItems, oldIdx, newIdx);
      const others = list.filter((l) => (group === "pinned" ? !l.pinned : l.pinned));
      const combined =
        group === "pinned" ? [...reorderedGroup, ...others] : [...others, ...reorderedGroup];
      const optimistic = combined.map((l, i) => ({ ...l, order: i * 100 }));
      setLinks(optimistic);
      void persistOrder(combined);
    };
  }

  async function togglePin(link: DashboardLink) {
    setBusy(true);
    try {
      const res = await fetch(`/api/links/${link.id}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pinned: !link.pinned }),
      });
      if (!res.ok) return;
      const { link: updated } = (await res.json()) as { link: DashboardLink };
      setLinks((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-5xl px-6 pb-24 pt-14">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/"
            className="text-xs uppercase tracking-wider text-white/40 transition hover:text-white/80"
          >
            ← Dashboard
          </Link>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            Admin
          </h1>
        </div>
        <button
          onClick={logout}
          className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/70 transition hover:border-white/20 hover:text-white"
        >
          Abmelden
        </button>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter…"
          className="flex-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder:text-white/40 outline-none focus:border-white/25"
        />
        <button
          onClick={startCreate}
          className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-white/90"
        >
          + Neuer Link
        </button>
      </div>

      {(creating || editingId) && (
        <Editor
          draft={draft}
          setDraft={setDraft}
          onSave={save}
          onCancel={cancel}
          busy={busy}
          editing={!!editingId}
        />
      )}

      <LinkSections
        pinned={filtered.filter((l) => l.pinned)}
        unpinned={filtered.filter((l) => !l.pinned)}
        sortable={!query}
        busy={busy}
        onDragEndPinned={handleDragEnd("pinned")}
        onDragEndUnpinned={handleDragEnd("unpinned")}
        onEdit={startEdit}
        onTogglePin={togglePin}
        onDelete={remove}
      />
    </main>
  );
}

function LinkSections({
  pinned,
  unpinned,
  sortable,
  busy,
  onDragEndPinned,
  onDragEndUnpinned,
  onEdit,
  onTogglePin,
  onDelete,
}: {
  pinned: DashboardLink[];
  unpinned: DashboardLink[];
  sortable: boolean;
  busy: boolean;
  onDragEndPinned: (e: DragEndEvent) => void;
  onDragEndUnpinned: (e: DragEndEvent) => void;
  onEdit: (l: DashboardLink) => void;
  onTogglePin: (l: DashboardLink) => void;
  onDelete: (id: string) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  return (
    <div className="mt-8 space-y-6">
      {pinned.length > 0 && (
        <div>
          <SectionLabel text="Gepinnt" />
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEndPinned}
          >
            <SortableContext items={pinned.map((l) => l.id)} strategy={verticalListSortingStrategy}>
              <RowList>
                {pinned.map((l) => (
                  <SortableRow
                    key={l.id}
                    link={l}
                    sortable={sortable}
                    busy={busy}
                    onEdit={onEdit}
                    onTogglePin={onTogglePin}
                    onDelete={onDelete}
                  />
                ))}
              </RowList>
            </SortableContext>
          </DndContext>
        </div>
      )}

      <div>
        {pinned.length > 0 && unpinned.length > 0 && <SectionLabel text="Alle" />}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEndUnpinned}
        >
          <SortableContext items={unpinned.map((l) => l.id)} strategy={verticalListSortingStrategy}>
            <RowList>
              {unpinned.map((l) => (
                <SortableRow
                  key={l.id}
                  link={l}
                  sortable={sortable}
                  busy={busy}
                  onEdit={onEdit}
                  onTogglePin={onTogglePin}
                  onDelete={onDelete}
                />
              ))}
              {unpinned.length === 0 && pinned.length === 0 && (
                <div className="px-4 py-10 text-center text-sm text-white/40">
                  Keine Einträge.
                </div>
              )}
            </RowList>
          </SortableContext>
        </DndContext>
      </div>

      {!sortable && (
        <p className="text-center text-[11px] text-white/30">
          Suchfilter aktiv — Drag &amp; Drop pausiert.
        </p>
      )}
    </div>
  );
}

function SectionLabel({ text }: { text: string }) {
  return (
    <h2 className="mb-2 px-1 text-[10px] font-medium uppercase tracking-[0.18em] text-white/40">
      {text}
    </h2>
  );
}

function RowList({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
      <div className="divide-y divide-white/5">{children}</div>
    </div>
  );
}

function SortableRow({
  link: l,
  sortable,
  busy,
  onEdit,
  onTogglePin,
  onDelete,
}: {
  link: DashboardLink;
  sortable: boolean;
  busy: boolean;
  onEdit: (l: DashboardLink) => void;
  onTogglePin: (l: DashboardLink) => void;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: l.id,
    disabled: !sortable,
  });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 10 : undefined,
    position: isDragging ? "relative" : undefined,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 bg-white/[0.01] px-3 py-3 transition hover:bg-white/[0.03]"
    >
      <button
        type="button"
        aria-label="Ziehen zum Umsortieren"
        className={`flex h-7 w-5 shrink-0 items-center justify-center text-white/30 transition hover:text-white ${
          sortable ? "cursor-grab active:cursor-grabbing" : "cursor-not-allowed opacity-30"
        }`}
        {...attributes}
        {...listeners}
      >
        <GripIcon />
      </button>
      <span
        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ background: l.accent ?? "#a78bfa" }}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium text-white">{l.title}</span>
          {l.pinned && (
            <span className="text-[10px] uppercase tracking-wider text-amber-400/80">
              pinned
            </span>
          )}
        </div>
        <div className="truncate text-[12px] text-white/40">
          {l.url || <span className="text-white/25">—</span>}
        </div>
      </div>
      <div className="hidden items-center gap-2 sm:flex">
        <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] uppercase tracking-wider text-white/60">
          {l.category}
        </span>
        <span
          title={STATUS_LABELS[getStatus(l)]}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[10px] font-medium"
          style={{
            borderColor: `${STATUS_COLORS[getStatus(l)]}40`,
            color: STATUS_COLORS[getStatus(l)],
            background: `${STATUS_COLORS[getStatus(l)]}12`,
          }}
        >
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ background: STATUS_COLORS[getStatus(l)] }}
          />
          {getStatus(l) === "wip" ? "WIP" : STATUS_LABELS[getStatus(l)]}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          onClick={() => onTogglePin(l)}
          disabled={busy}
          className="rounded-md border border-white/10 bg-white/[0.02] px-2 py-1 text-xs text-white/70 transition hover:border-white/25 hover:text-white"
        >
          {l.pinned ? "Unpin" : "Pin"}
        </button>
        <button
          onClick={() => onEdit(l)}
          className="rounded-md border border-white/10 bg-white/[0.02] px-2 py-1 text-xs text-white/70 transition hover:border-white/25 hover:text-white"
        >
          Bearbeiten
        </button>
        <button
          onClick={() => onDelete(l.id)}
          disabled={busy}
          className="rounded-md border border-rose-500/20 bg-rose-500/5 px-2 py-1 text-xs text-rose-300 transition hover:border-rose-500/40 hover:text-rose-200"
        >
          Löschen
        </button>
      </div>
    </div>
  );
}

function GripIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden>
      <circle cx="9" cy="6" r="1.4" />
      <circle cx="15" cy="6" r="1.4" />
      <circle cx="9" cy="12" r="1.4" />
      <circle cx="15" cy="12" r="1.4" />
      <circle cx="9" cy="18" r="1.4" />
      <circle cx="15" cy="18" r="1.4" />
    </svg>
  );
}

function Editor({
  draft,
  setDraft,
  onSave,
  onCancel,
  busy,
  editing,
}: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  onSave: () => void;
  onCancel: () => void;
  busy: boolean;
  editing: boolean;
}) {
  return (
    <div className="card-surface mt-6 rounded-2xl p-5">
      <h2 className="text-sm font-medium text-white">
        {editing ? "Eintrag bearbeiten" : "Neuer Eintrag"}
      </h2>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Titel">
          <input
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            className="admin-input"
            autoFocus
          />
        </Field>
        <Field label="URL">
          <input
            value={draft.url}
            onChange={(e) => setDraft({ ...draft, url: e.target.value })}
            placeholder="https://..."
            className="admin-input"
          />
        </Field>
        <Field label="Beschreibung" className="sm:col-span-2">
          <input
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            className="admin-input"
          />
        </Field>
        <Field label="Kategorie">
          <select
            value={draft.category}
            onChange={(e) =>
              setDraft({ ...draft, category: e.target.value as LinkCategory })
            }
            className="admin-input"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select
            value={draft.status}
            onChange={(e) =>
              setDraft({ ...draft, status: e.target.value as LinkStatus })
            }
            className="admin-input"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Akzentfarbe">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={draft.accent}
              onChange={(e) => setDraft({ ...draft, accent: e.target.value })}
              className="h-9 w-12 cursor-pointer rounded-md border border-white/10 bg-transparent p-1"
            />
            <div className="flex flex-wrap gap-1.5">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setDraft({ ...draft, accent: c })}
                  aria-label={c}
                  className={`h-6 w-6 rounded-md border transition ${
                    draft.accent === c ? "border-white" : "border-white/10"
                  }`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
        </Field>
        <Field label="Icon-URL (optional)" className="sm:col-span-2">
          <div className="flex items-center gap-3">
            <input
              value={draft.iconUrl}
              onChange={(e) => setDraft({ ...draft, iconUrl: e.target.value })}
              placeholder="Leer lassen → automatisch Favicon von der URL"
              className="admin-input"
            />
            <IconPreview draft={draft} />
          </div>
        </Field>
      </div>
      <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-sm text-white/70">
        <input
          type="checkbox"
          checked={draft.pinned}
          onChange={(e) => setDraft({ ...draft, pinned: e.target.checked })}
          className="h-4 w-4 rounded border-white/30 bg-transparent"
        />
        Oben anpinnen
      </label>
      <div className="mt-5 flex items-center justify-end gap-2">
        <button
          onClick={onCancel}
          disabled={busy}
          className="rounded-lg border border-white/10 bg-white/[0.02] px-4 py-2 text-sm text-white/70 transition hover:border-white/20 hover:text-white"
        >
          Abbrechen
        </button>
        <button
          onClick={onSave}
          disabled={busy || !draft.title.trim()}
          className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "…" : "Speichern"}
        </button>
      </div>
      <style jsx>{`
        :global(.admin-input) {
          width: 100%;
          border-radius: 0.5rem;
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(255, 255, 255, 0.04);
          padding: 0.55rem 0.75rem;
          font-size: 0.875rem;
          color: white;
          outline: none;
          transition: border-color 0.15s;
        }
        :global(.admin-input:focus) {
          border-color: rgba(255, 255, 255, 0.3);
        }
      `}</style>
    </div>
  );
}

function IconPreview({ draft }: { draft: Draft }) {
  const source = draft.iconUrl.trim() || autoFaviconUrl(draft.url) || null;
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [source]);
  const show = !!source && !failed;
  return (
    <div
      key={source}
      className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg text-sm font-semibold text-black"
      style={{
        background: show
          ? "rgba(255,255,255,0.04)"
          : `linear-gradient(135deg, ${draft.accent}, ${draft.accent}99)`,
        border: show ? `1px solid ${draft.accent}33` : undefined,
      }}
    >
      {show ? (
        <img
          src={source!}
          alt=""
          className="h-6 w-6 object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        <span>{(draft.title.trim() || "?").charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[11px] uppercase tracking-wider text-white/40">
        {label}
      </span>
      {children}
    </label>
  );
}
