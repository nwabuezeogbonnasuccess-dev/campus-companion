// Search that forgives typing mistakes and works offline.
import { categories, type Place } from "@/lib/places";

export function plain(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // accents
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// True when two words differ by one slip: a wrong, missing, extra or swapped letter.
function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.slice(i + 1) === b.slice(i + 1)) return true;
  if (a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)) return true;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

// How well one typed word fits some text: 0 = not at all.
function fit(word: string, text: string): number {
  let best = 0;
  for (const w of text.split(" ")) {
    if (w === word) return 4;
    if (w.startsWith(word)) best = Math.max(best, 3);
    else if (word.length >= 4 && (oneSlip(word, w) || oneSlip(word, w.slice(0, word.length)))) best = Math.max(best, 1);
  }
  return best;
}

// Keeps the items where every typed word fits somewhere, best first.
// Each field has a weight, so a match in the name beats one in the description.
export function rank<T>(items: T[], query: string, fields: (item: T) => [text: string, weight: number][]): T[] {
  const words = plain(query).split(" ").filter(Boolean);
  if (!words.length) return items;
  const scored: { item: T; score: number }[] = [];
  for (const item of items) {
    const texts = fields(item).map(([text, weight]) => [plain(text), weight] as const);
    let score = 0;
    const all = words.every((word) => {
      const best = Math.max(...texts.map(([text, weight]) => fit(word, text) * weight));
      score += best;
      return best > 0;
    });
    if (all) scored.push({ item, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.item);
}

export function searchPlaces(places: Place[], query: string): Place[] {
  return rank(places, query, (p) => [
    [p.name, 5],
    [[...(p.otherNames ?? []), ...(p.searchWords ?? [])].join(" "), 4],
    [(p.departments ?? []).join(" "), 4],
    [p.partOf ?? "", 3],
    [categories[p.category], 2],
    [p.about ?? "", 1],
  ]);
}

// The department a search found, when the typed words fit one of a faculty's departments
// better than its own name, so the result can say "Accountancy is here".
export function departmentFound(place: Place, query: string): string | null {
  const words = plain(query).split(" ").filter(Boolean);
  if (!words.length || !place.departments) return null;
  const fitsAll = (text: string) => words.every((word) => fit(word, plain(text)) >= 3);
  if (fitsAll([place.name, ...(place.otherNames ?? [])].join(" "))) return null;
  return place.departments.find(fitsAll) ?? null;
}
