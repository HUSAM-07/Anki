import { env } from "cloudflare:workers";
import {
  seeds,
  mergeLibrary,
  stepById,
  type SavedSchedule,
  currentLesson,
  newSchedule,
  schedule,
  validateConcept,
  type Rating,
  type Item,
} from "./learning";
export type Review = { id: string; cardId: string; rating: Rating; at: number };
type RecordRow = { card_id: string; concept: string; schedule: string };
export function identity(req: Request): string | null {
  return req.headers.get("oai-authenticated-user-id") || null;
}
function db() {
  if (!env.DB) throw Error("Storage binding unavailable");
  return env.DB;
}
function parse(row: RecordRow): Item {
  return { ...JSON.parse(row.concept), schedule: JSON.parse(row.schedule) };
}
// The browser already has a versioned copy of the course text. Send only
// persisted schedules, personal cards and history on its initial sync.
export async function readProgress(user: string) {
  const rows = await db()
    .prepare("SELECT card_id,concept,schedule FROM cards WHERE user_id=?")
    .bind(user)
    .all<RecordRow>();
  const schedules: SavedSchedule[] = [];
  const items: Item[] = [];
  for (const row of rows.results) {
    if (stepById.has(row.card_id)) schedules.push([row.card_id, JSON.parse(row.schedule)]);
    else items.push(parse(row));
  }
  const history = await db()
    .prepare(
      "SELECT id,card_id AS cardId,rating,reviewed_at AS at FROM reviews WHERE user_id=? ORDER BY reviewed_at DESC LIMIT 10000",
    )
    .bind(user)
    .all<Review>();
  return { items, schedules, history: history.results };
}
export async function readState(user: string) {
  const { items, schedules, history } = await readProgress(user);
  return { items: mergeLibrary(items, schedules), history };
}
async function find(user: string, id: string): Promise<Item> {
  const row = await db()
    .prepare("SELECT card_id,concept,schedule FROM cards WHERE user_id=? AND card_id=?")
    .bind(user, id)
    .first<RecordRow>();
  if (row) return currentLesson(parse(row));
  const c = seeds.find((x) => x.id === id);
  if (!c) throw Error("Concept not found");
  return { ...c, schedule: newSchedule() };
}
function statement(user: string, item: Item) {
  const { schedule, ...concept } = item;
  return db()
    .prepare(
      "INSERT INTO cards(user_id,card_id,concept,schedule,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(user_id,card_id) DO UPDATE SET concept=excluded.concept,schedule=excluded.schedule,updated_at=excluded.updated_at",
    )
    .bind(user, item.id, JSON.stringify(concept), JSON.stringify(schedule), Date.now());
}
export async function addConcepts(user: string, input: unknown) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 40) throw Error("Supply 1–40 concepts.");
  const items = input.map(validateConcept).map((c) => ({ ...c, schedule: newSchedule() }));
  await db().batch(items.map((item) => statement(user, item)));
  return items;
}
export async function markConcept(user: string, id: string, marked: boolean) {
  const item = await find(user, id);
  item.schedule = {
    ...item.schedule,
    marked,
    due: marked ? Math.min(item.schedule.due, Date.now()) : item.schedule.due,
  };
  await statement(user, item).run();
  return item;
}
export async function rateConcept(user: string, id: string, rating: Rating) {
  if (!["again", "hard", "good", "easy"].includes(rating)) throw Error("Unknown rating.");
  const item = await find(user, id);
  const now = Date.now();
  item.schedule = schedule(item.schedule, rating, now);
  const review = { id: crypto.randomUUID(), cardId: id, rating, at: now };
  await db().batch([
    statement(user, item),
    db()
      .prepare("INSERT INTO reviews(id,user_id,card_id,rating,reviewed_at) VALUES(?,?,?,?,?)")
      .bind(review.id, user, id, rating, now),
  ]);
  return { item, review };
}
