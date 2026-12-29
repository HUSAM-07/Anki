import type { Item } from "./learning";

// Lower scores are better. A direct match in a title comes before mentions in
// supporting text. Keep lesson order for ties, and across the full library.
function rank(item: Item, text: string) {
  const title = item.title.toLowerCase();
  if (title.startsWith(text)) return 0;
  if (title.includes(text)) return 1;
  return [item.module, item.question, item.domain, item.explanation].some((field) =>
    field.toLowerCase().includes(text),
  )
    ? 2
    : -1;
}

export function quickMatches(items: Item[], query: string) {
  const text = query.trim().toLowerCase();
  if (!text) return [];
  const buckets: Item[][] = [[], [], []];
  for (const item of items) {
    const score = rank(item, text);
    if (score >= 0) buckets[score].push(item);
  }
  return buckets.flat();
}

export const filters = ["All concepts", "Marked", "Due", "Unseen", "Reviewed", "Personal"];
export function libraryMatches(
  items: Item[],
  query: string,
  filter: string,
  now: number,
  lessonIds: ReadonlyMap<string, number>,
) {
  const text = query.trim().toLowerCase();
  return items.filter((item) => {
    if (text && rank(item, text) < 0) return false;
    const { marked, reps, due } = item.schedule;
    switch (filter) {
      case "Marked":
        return marked;
      case "Due":
        return (reps > 0 || marked) && due <= now;
      case "Unseen":
        return !reps;
      case "Reviewed":
        return reps > 0;
      case "Personal":
        return !lessonIds.has(item.id);
      default:
        return true;
    }
  });
}
