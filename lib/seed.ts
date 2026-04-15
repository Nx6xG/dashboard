import type { LinkCategory } from "./types";

type SeedLink = {
  title: string;
  url: string;
  description?: string;
  category: LinkCategory;
  accent?: string;
  pinned?: boolean;
};

export const seedLinks: SeedLink[] = [
  { title: "nicogrim", url: "", description: "Persönliche Hauptseite", category: "Website", accent: "#a78bfa", pinned: true },
  { title: "nico-site", url: "", description: "Portfolio-Variante", category: "Website", accent: "#f472b6" },
  { title: "buqqo", url: "", description: "Buqqo Landing", category: "Website", accent: "#60a5fa" },
  { title: "Deutsch Matura", url: "", description: "Lernressourcen für die Matura", category: "Website", accent: "#34d399" },
  { title: "Produkt Website", url: "", description: "Produkt-Landing", category: "Website", accent: "#fbbf24" },
  { title: "Parfum Website", url: "", description: "Begleitseite zur Parfum-App", category: "Website", accent: "#fb7185" },
  { title: "Friends Website", url: "", description: "Friends-App Begleitseite", category: "Website", accent: "#38bdf8" },
  { title: "Bildbearbeitung", url: "", description: "Bildbearbeitungs-Tool", category: "Website", accent: "#c084fc" },

  { title: "Budget App", url: "", description: "Persönliches Budget tracken", category: "App", accent: "#4ade80" },
  { title: "Fakten App", url: "", description: "Täglich eine Faktensammlung", category: "App", accent: "#f59e0b" },
  { title: "Friends App", url: "", description: "Freundschaften organisieren", category: "App", accent: "#38bdf8" },
  { title: "Lern App", url: "", description: "Lernkarten & Quizzes", category: "App", accent: "#a78bfa" },
  { title: "Parfum Mobile", url: "", description: "Parfum-Sammlung unterwegs", category: "App", accent: "#fb7185" },
  { title: "Todo App", url: "", description: "Minimaler Task-Tracker", category: "App", accent: "#ef4444" },
  { title: "Wo war ich?", url: "", description: "Orts-Erinnerungen", category: "App", accent: "#22d3ee" },
  { title: "Parfum Sammlung V2", url: "", description: "Desktop-Parfum-Manager", category: "App", accent: "#e879f9" },

  { title: "Spotify Quiz", url: "", description: "Quiz auf Basis deiner Playlists", category: "Project", accent: "#1db954" },
  { title: "Webgames", url: "", description: "Kleine Browser-Spiele", category: "Project", accent: "#f97316" },
  { title: "GRIND", url: "", description: "Produktivitäts-Experiment", category: "Project", accent: "#eab308" },
  { title: "Recolor", url: "", description: "Bild-Recoloring-Tool", category: "Project", accent: "#ec4899" },
  { title: "Netzwerkprotokolle", url: "", description: "Infoseite zu Protokollen", category: "Project", accent: "#60a5fa" },
];
