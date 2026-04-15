import { Redis } from "@upstash/redis";
import { readFileSync } from "node:fs";

// Load .env.local manually
const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
for (const line of env.split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

const KEY = "dashboard:links";

// title (exact match) -> URL
const urlMap = {
  "Friends App": "https://friends.nico-grim.me",
  "Webgames": "https://games.nico-grim.me",
  "Lern App": "https://lernen.nico-grim.me",
  "Bildbearbeitung": "https://imagetool.nico-grim.me",
  "Parfum Sammlung V2": "https://flacon.nico-grim.me",
};

// New entries not in seed
const newLinks = [
  {
    title: "Blog",
    url: "https://blog.nico-grim.me",
    description: "Persönlicher Blog",
    category: "Website",
    accent: "#94a3b8",
  },
  {
    title: "Homelab Hardware",
    url: "https://hardware.nico-grim.me",
    description: "Homelab Hardware-Lineup",
    category: "Project",
    accent: "#22d3ee",
  },
];

const links = (await redis.get(KEY)) ?? [];
console.log(`Loaded ${links.length} links.`);

let updated = 0;
for (const l of links) {
  if (urlMap[l.title]) {
    l.url = urlMap[l.title];
    updated++;
    console.log(`  ✓ ${l.title} → ${l.url}`);
  }
}

for (const n of newLinks) {
  if (!links.some((l) => l.title === n.title)) {
    links.unshift({
      id: crypto.randomUUID(),
      ...n,
      pinned: false,
      createdAt: Date.now(),
    });
    console.log(`  + ${n.title} → ${n.url}`);
  }
}

await redis.set(KEY, links);
console.log(`\nDone. Updated ${updated}, now ${links.length} total.`);
