import { BUILDINGS, CATEGORY_META, type Building } from "@/lib/campus-data";

export interface SearchResult {
  building: Building;
  score: number;
  matchedField: "name" | "short" | "department" | "category" | "description";
}

/**
 * Lightweight fuzzy search over campus buildings, departments, and category
 * labels. Ranked so an exact prefix match beats a substring match, which
 * beats a description hit.
 */
export function searchCampus(query: string, limit = 12): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const out: SearchResult[] = [];
  for (const b of BUILDINGS) {
    const name = b.name.toLowerCase();
    const short = b.short?.toLowerCase() ?? "";
    const cat = CATEGORY_META[b.category].label.toLowerCase();
    const desc = b.description.toLowerCase();
    let score = 0;
    let matched: SearchResult["matchedField"] | null = null;
    if (name.startsWith(q)) {
      score = 100;
      matched = "name";
    } else if (short && short.startsWith(q)) {
      score = 95;
      matched = "short";
    } else if (name.includes(q)) {
      score = 75;
      matched = "name";
    } else if (b.departments?.some((d) => d.toLowerCase().includes(q))) {
      score = 70;
      matched = "department";
    } else if (cat.includes(q) || b.category.includes(q)) {
      score = 50;
      matched = "category";
    } else if (desc.includes(q)) {
      score = 30;
      matched = "description";
    }
    if (matched) out.push({ building: b, score, matchedField: matched });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Suggestions to show before the user types. */
export function popularSearches(limit = 6): Building[] {
  return BUILDINGS.filter((b) =>
    ["library", "cse", "canteen", "medical", "gate", "auditorium"].includes(b.id),
  ).slice(0, limit);
}
