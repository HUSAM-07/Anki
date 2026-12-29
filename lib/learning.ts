import curriculum from "./curriculum.json" with { type: "json" };
export type Concept = {
  id: string;
  domain: string;
  module: string;
  level: number;
  title: string;
  question: string;
  answer: string;
  explanation: string;
  example: string;
  exercise: string;
  solution: string;
  diagram?: string;
  prerequisites?: string[];
};
export const domains = [
  { name: "AI & ML", icon: "brain", color: "#5378e5", desc: "From data to generalization" },
  { name: "Deep learning", icon: "layers", color: "#8a65c7", desc: "Neurons, gradients and transformers" },
  { name: "Mathematics", icon: "sigma", color: "#14856e", desc: "The language of reasoning" },
  { name: "Computer science", icon: "code", color: "#41778d", desc: "Systems, algorithms and data" },
  { name: "Networking", icon: "network", color: "#b17935", desc: "How computers communicate" },
  { name: "Physics", icon: "atom", color: "#d36460", desc: "Understand the physical world" },
  { name: "Economics & finance", icon: "chart", color: "#887761", desc: "Scarcity, incentives and risk" },
  { name: "Robotics", icon: "bot", color: "#376888", desc: "Intelligence in the physical world" },
];
export const stages = ["Foundation", "Intermediate", "Advanced"];
export const paths = curriculum;
export const seeds: Concept[] = paths.flatMap(({ domain, modules }) =>
  modules.flatMap(({ name, level, cards }) =>
    cards.map((card) => ({ ...card, domain, module: name, level })),
  ),
);
const byId = new Map(seeds.map((card) => [card.id, card]));
export const stepById = new Map(
  paths.flatMap((path) =>
    path.modules.flatMap((module) => module.cards).map((card, index) => [card.id, index + 1] as const),
  ),
);

// Weave the subjects one lesson at a time. Each subject stays in reading order,
// and bridges (such as derivatives before gradient descent) come first.
function studyOrder() {
  const rank = new Map<string, number>();
  const remaining = [...seeds].sort((a, b) => stepById.get(a.id)! - stepById.get(b.id)!);
  while (remaining.length) {
    const visited = new Set<string>();
    const index = remaining.findIndex((card) => {
      if (visited.has(card.domain)) return false;
      visited.add(card.domain);
      return card.prerequisites?.every((id) => rank.has(id)) ?? true;
    });
    if (index < 0) throw Error("Missing or cyclic prerequisite at " + remaining[0].id);
    const [card] = remaining.splice(index, 1);
    rank.set(card.id, rank.size);
  }
  return rank;
}
const order = studyOrder();
export type Rating = "again" | "hard" | "good" | "easy";
export type Schedule = {
  due: number;
  interval: number;
  ease: number;
  reps: number;
  lapses: number;
  marked: boolean;
  last?: number;
  lastRating?: Rating;
};
export type Item = Concept & { schedule: Schedule };
export const newSchedule = (): Schedule => ({
  due: 0,
  interval: 0,
  ease: 2.5,
  reps: 0,
  lapses: 0,
  marked: false,
});
const DAY = 86400000;
export function schedule(s: Schedule, r: Rating, now = Date.now()): Schedule {
  let interval: number,
    ease = s.ease,
    lapses = s.lapses;
  if (r === "again") {
    ease = Math.max(1.3, ease - 0.2);
    interval = 10 / 1440;
    lapses++;
  } else if (r === "hard") {
    ease = Math.max(1.3, ease - 0.15);
    interval = s.interval < 1 ? 0.25 : Math.max(1, Math.round(s.interval * 1.2));
  } else if (r === "good") {
    interval = s.interval < 1 ? 1 : s.interval === 1 ? 3 : Math.max(2, Math.round(s.interval * ease));
  } else {
    ease = Math.min(3.2, ease + 0.15);
    interval = s.interval < 1 ? 4 : Math.max(4, Math.round(s.interval * ease * 1.3));
  }
  interval = Math.min(3650, interval);
  return {
    ...s,
    due: now + interval * DAY,
    interval,
    ease,
    reps: s.reps + 1,
    lapses,
    last: now,
    lastRating: r,
  };
}
export const formatInterval = (s: Schedule, r: Rating) => {
  const i = schedule(s, r, 0).interval;
  return i < 1 / 24 ? Math.round(i * 1440) + " min" : i < 1 ? Math.round(i * 24) + "h" : i + "d";
};
// A saved copy of an older lesson owns its schedule. The current curriculum
// supplies the text and position. User-created cards keep all their own fields.
export function currentLesson(item: Item): Item {
  const card = byId.get(item.id);
  return card ? { ...card, schedule: item.schedule } : item;
}

export type SavedSchedule = [string, Schedule];
export function mergeLibrary(stored: Item[], schedules: SavedSchedule[] = []): Item[] {
  const progress = new Map(schedules);
  const items = new Map(
    seeds.map((card) => [card.id, { ...card, schedule: progress.get(card.id) ?? newSchedule() }]),
  );
  for (const item of stored) items.set(item.id, currentLesson(item));
  return Array.from(items.values());
}

export function queue(items: Item[], now = Date.now()) {
  const score = (x: Item) =>
    (x.schedule.marked ? 1e8 : 0) +
    (x.schedule.reps > 0 ? 1e7 : 0) +
    x.schedule.lapses * 1e5 +
    (x.schedule.due > 0 ? Math.min(1e6, (now - x.schedule.due) / 60) : 0) -
    x.level * 100;
  return items
    .filter((i) => i.schedule.due <= now)
    .sort((a, b) => {
      if (!a.schedule.reps && !b.schedule.reps && !a.schedule.marked && !b.schedule.marked) {
        const first = order.get(a.id),
          second = order.get(b.id);
        if (first !== undefined && second !== undefined) return first - second;
        // Keep personal cards accessible alongside the built-in material.
        if (first === undefined && second !== undefined) return -1;
        if (second === undefined && first !== undefined) return 1;
      }
      return score(b) - score(a);
    });
}

// Apply the new-card allowance after selecting a subject. Previously the
// first ten mixed cards could leave a chosen subject with no study button.
export function sessionCards(due: Item[], newDone: number, subject = "All subjects") {
  const scope = due.filter((c) => subject === "All subjects" || c.domain === subject);
  const reviews = scope.filter((c) => c.schedule.marked || c.schedule.reps > 0);
  const fresh = scope.filter((c) => !c.schedule.marked && !c.schedule.reps);
  return [...reviews, ...fresh.slice(0, Math.max(0, 10 - newDone))];
}

export function validateConcept(input: unknown): Concept {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw Error("A concept must be an object");
  const x = input as Record<string, unknown>;
  function field(name: string) {
    const value = x[name];
    if (typeof value !== "string" || !value.trim() || value.length > 8000) {
      throw Error("Missing or too long: " + name);
    }
    return value.trim();
  }
  const result: Concept = {
    id: crypto.randomUUID(),
    level: x.level === 2 || x.level === 3 ? x.level : 1,
    title: field("title"),
    question: field("question"),
    answer: field("answer"),
    explanation: field("explanation"),
    example: field("example"),
    exercise: field("exercise"),
    solution: field("solution"),
    domain: field("domain"),
    module: field("module"),
  };
  const diagrams = [
    "model",
    "training",
    "neuron",
    "gradient",
    "regression",
    "attention",
    "transformer",
    "dns",
    "feedback",
    "trig",
    "supply",
  ];
  if (typeof x.diagram === "string" && diagrams.includes(x.diagram)) result.diagram = x.diagram;
  if (Array.isArray(x.prerequisites))
    result.prerequisites = x.prerequisites.filter((v) => typeof v === "string").slice(0, 20);
  return result;
}
