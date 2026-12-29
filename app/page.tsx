"use client";
import { useState, useEffect, useEffectEvent, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Brain,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Code2,
  Command,
  Download,
  Flag,
  ListFilter,
  Plus,
  Search,
  Sparkles,
  X,
  LogOut,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { SubjectDrawing } from "./doodles";
import {
  domains,
  paths,
  stepById,
  stages,
  mergeLibrary,
  sessionCards,
  newSchedule,
  queue,
  schedule,
  formatInterval,
  validateConcept,
  type Concept,
  type Item,
  type SavedSchedule,
  type Rating,
} from "../lib/learning";
type Review = { id: string; cardId: string; rating: Rating; at: number };
type Data = { items: Item[]; history: Review[] };
type View = "today" | "library" | "progress" | "mission" | "review" | "detail";
const storage = "ihusam-anki-v1";
const starter: Data = { items: mergeLibrary([]), history: [] };
const NAV = [
  { id: "today", name: "Today" },
  { id: "library", name: "Library" },
  { id: "progress", name: "Progress" },
  { id: "mission", name: "Mission" },
] as const;
const RATING: { id: Rating; name: string; sub: string }[] = [
  { id: "again", name: "Again", sub: "Forgot" },
  { id: "hard", name: "Hard", sub: "Some gaps" },
  { id: "good", name: "Good", sub: "Recalled" },
  { id: "easy", name: "Easy", sub: "Confident" },
];
const day = (n: number) =>
  new Date(n).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Dubai",
  });
const dateLabel = (n: number) =>
  !n
    ? "New"
    : n <= Date.now()
      ? "Due now"
      : new Date(n).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
function Diagram({ type }: { type?: string }) {
  if (!type) return null;
  const flow: Record<string, string[]> = {
    model: ["Input x", "Model f(x)", "Prediction ŷ"],
    training: ["Data & target", "Predict with model", "Compute loss", "Update parameters"],
    transformer: ["Text → tokens", "Embeddings", "Attention + MLP", "Next-token logits"],
    dns: ["Browser", "DNS resolver", "Authoritative DNS", "IP / alias"],
    feedback: ["Target", "Controller", "Actuator", "Sensor → feedback"],
    attention: ["Query · Keys", "Softmax weights", "Weighted values"],
    neuron: ["Inputs x", "Weighted sum + bias", "Activation f(z)"],
  };
  if (flow[type])
    return (
      <div className="diagram">
        <div className="diagram-title">How it works</div>
        <div className="flow">
          {flow[type].map((label, i) => (
            <div className="flow-part" key={label}>
              {i > 0 && <ChevronRight className="flow-chevron" size={16} />}
              <div className="flow-node">{label}</div>
            </div>
          ))}
        </div>
        {["training", "feedback"].includes(type) && (
          <div className="feedback-line">
            ↶ &nbsp;{" "}
            {type === "feedback"
              ? "Measured output informs the next control command"
              : "Loss gradients inform the next parameter update"}
          </div>
        )}
      </div>
    );
  if (type === "regression" || type === "gradient" || type === "supply" || type === "trig")
    return (
      <div className="diagram">
        <div className="diagram-title">
          {type === "trig"
            ? "Coordinate projection"
            : type === "gradient"
              ? "Minimizing a loss"
              : type === "supply"
                ? "Supply and demand"
                : "A fitted linear model"}
        </div>
        <svg viewBox="0 0 480 200" role="img" aria-label={type + " concept diagram"}>
          <g stroke="var(--muted)" strokeWidth="1.3" fill="none">
            <path d="M50 15V166H448" />
            <path d="M50 116H448M50 66H448" strokeDasharray="4 6" opacity=".55" />
          </g>
          {type === "regression" ? (
            <>
              <path d="M60 151L426 35" stroke="var(--purple)" strokeWidth="3" />
              {[
                [93, 146],
                [150, 111],
                [210, 112],
                [260, 78],
                [325, 76],
                [395, 38],
              ].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="5" fill="var(--accent)" />
              ))}
              <text x="300" y="48" fontSize="13" fill="var(--purple)">
                ŷ = wx + b
              </text>
            </>
          ) : type === "gradient" ? (
            <>
              <path d="M75 27Q245 251 418 27" stroke="var(--purple)" fill="none" strokeWidth="3" />
              <circle cx="370" cy="84" r="6" fill="var(--ink)" />
              <circle cx="324" cy="120" r="5" fill="var(--purple)" />
              <path d="M362 92L331 115l10 -1" fill="none" stroke="var(--ink)" strokeWidth="2" />
              <text x="285" y="60" fontSize="13" fill="var(--ink)">
                − learning rate × gradient
              </text>
            </>
          ) : type === "supply" ? (
            <>
              <path d="M70 145L420 28" stroke="var(--purple)" strokeWidth="3" />
              <path d="M70 28L420 145" stroke="var(--ink)" strokeWidth="3" />
              <circle cx="245" cy="86.5" r="5" fill="var(--ink)" />
              <text x="356" y="26" fontSize="13" fill="var(--purple)">
                Supply
              </text>
              <text x="345" y="159" fontSize="13" fill="var(--ink)">
                Demand
              </text>
              <text x="255" y="82" fontSize="13" fill="var(--ink)">
                Equilibrium
              </text>
            </>
          ) : (
            <>
              <path d="M70 166L340 166L340 40Z" fill="var(--pale)" stroke="var(--purple)" strokeWidth="2" />
              <path d="M112 166A42 42 0 0 0 108 149" fill="none" stroke="var(--ink)" strokeWidth="2" />
              <text x="117" y="151" fontSize="14" fill="var(--ink)">
                θ
              </text>
              <text x="172" y="191" fontSize="14" fill="var(--purple)">
                L cos θ
              </text>
              <text x="350" y="105" fontSize="14" fill="var(--purple)">
                L sin θ
              </text>
              <text x="183" y="90" fontSize="14" fill="var(--purple)">
                L
              </text>
            </>
          )}
        </svg>
      </div>
    );
  return null;
}
const checkpoints = new Map(
  paths.flatMap(({ modules }) =>
    modules.flatMap(({ cards, checkpoint, level }) =>
      checkpoint ? [[cards[cards.length - 1].id, { ...checkpoint, stage: stages[level - 1] }] as const] : [],
    ),
  ),
);

function Checkpoint({ id }: { id: string }) {
  const check = checkpoints.get(id);
  if (!check) return null;
  return (
    <details className="checkpoint">
      <summary>
        {check.stage} checkpoint · {check.title}
      </summary>
      <p>{check.problem}</p>
      <details>
        <summary>Worked solution</summary>
        <div className="solution">{check.solution}</div>
      </details>
    </details>
  );
}

function Lesson({ item, exercise = true }: { item: Item; exercise?: boolean }) {
  const [solution, setSolution] = useState(false);
  return (
    <div className="lesson">
      <div className="answer-highlight">
        <span className="eyebrow">The answer</span>
        <p>{item.answer}</p>
      </div>
      <section>
        <h3>From first principles</h3>
        <p>{item.explanation}</p>
      </section>
      <Diagram type={item.diagram} />
      <section>
        <h3>Connect it to reality</h3>
        <p>{item.example}</p>
      </section>
      {exercise && (
        <section className="exercise">
          <div className="exercise-heading">
            <Code2 size={17} />
            <h3>Learn by doing</h3>
          </div>
          <p>{item.exercise}</p>
          <button className="text-button" onClick={() => setSolution(!solution)}>
            {solution ? "Hide solution" : "Reveal solution"}{" "}
            <ChevronDown size={14} className={solution ? "rotate" : ""} />
          </button>
          {solution && <div className="solution">{item.solution}</div>}
        </section>
      )}
      {exercise && <Checkpoint id={item.id} />}
    </div>
  );
}
function App() {
  const [data, setData] = useState<Data>(starter),
    [mode, setMode] = useState<"loading" | "cloud" | "local" | "error">("loading"),
    [view, setView] = useState<View>("today"),
    [domain, setDomain] = useState("All subjects"),
    [filter, setFilter] = useState("All concepts"),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState<string | null>(null),
    [reading, setReading] = useState(false),
    [revealed, setRevealed] = useState(false),
    [busy, setBusy] = useState(false),
    [addOpen, setAddOpen] = useState(false),
    [toast, setToast] = useState(""),
    [sessionCount, setSessionCount] = useState(0),
    [sessionTotal, setSessionTotal] = useState(0),
    [sessionScope, setSessionScope] = useState("All subjects"),
    [note, setNote] = useState(""),
    [now, setNow] = useState(() => Date.now()),
    [revision, setRevision] = useState(0);
  const [importMode, setImportMode] = useState(false),
    [raw, setRaw] = useState(""),
    [form, setForm] = useState({
      title: "",
      domain: "AI & ML",
      module: "Foundations",
      level: 1,
      question: "",
      answer: "",
      explanation: "",
      example: "",
      exercise: "",
      solution: "",
    }),
    [formError, setFormError] = useState("");
  const [draftError, setDraftError] = useState(""),
    [topic, setTopic] = useState(""),
    [generating, setGenerating] = useState(false);
  const mutationLock = useRef(false);
  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const r = await fetch("/api/learning?view=progress", { cache: "no-store" });
        if (r.ok) {
          const { items, schedules, history } = (await r.json()) as Data & { schedules?: SavedSchedule[] };
          if (alive) {
            setData({ items: mergeLibrary(items, schedules), history });
            setMode("cloud");
          }
          return;
        }
        if (r.status === 401) {
          if (process.env.NODE_ENV === "production") {
            window.location.replace("/");
            return;
          }
          const saved = localStorage.getItem(storage);
          if (alive) {
            if (saved)
              try {
                const local = JSON.parse(saved) as Data;
                setData({ ...local, items: mergeLibrary(local.items) });
              } catch {}
            setMode("local");
          }
          return;
        }
        throw Error("Could not sync");
      } catch {
        if (alive) setMode("error");
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [revision]);
  useEffect(() => {
    if (mode === "local") localStorage.setItem(storage, JSON.stringify(data));
  }, [data, mode]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const items = data.items,
    history = data.history,
    todayHistory = history.filter((h) => day(h.at) === day(now));
  const studiedToday = new Set(todayHistory.map((h) => h.cardId));
  const newDone = items.filter(
    (c) =>
      c.schedule.reps > 0 &&
      studiedToday.has(c.id) &&
      history.filter((h) => h.cardId === c.id).every((h) => day(h.at) === day(now)),
  ).length;
  const allDue = queue(items, now);
  const reviewDue = allDue.filter((c) => c.schedule.reps > 0);
  const available = sessionCards(allDue, newDone);
  const subjectQueue = sessionCards(allDue, newDone, domain);
  const path = paths.find((p) => p.domain === domain);
  const lessons = items.filter((c) => c.domain === domain && stepById.has(c.id));
  const reviewed = new Set(lessons.filter((c) => c.schedule.reps > 0).map((c) => c.id));
  const studied = reviewed.size;
  const showPath = path && !query && filter === "All concepts";
  const current = items.find((c) => c.id === selected);
  const step = current && stepById.get(current.id);
  const nextLesson =
    step && current
      ? items.find((c) => c.domain === current.domain && stepById.get(c.id) === step + 1)
      : undefined;
  const returnView = sessionScope === "All subjects" ? "today" : "library";
  const known = items.filter((c) => c.schedule.reps > 0).length;
  const marked = items.filter((c) => c.schedule.marked).length;
  const dateText = new Date(now).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Dubai",
  });
  const subjects = Array.from(new Set([...domains.map((x) => x.name), ...items.map((x) => x.domain)]));
  const visible =
    view !== "library"
      ? []
      : items.filter(
          (c) =>
            (domain === "All subjects" || c.domain === domain) &&
            (!query ||
              [c.title, c.question, c.module, c.domain, c.explanation]
                .join(" ")
                .toLowerCase()
                .includes(query.toLowerCase())) &&
            (filter === "All concepts" ||
              (filter === "Marked" && c.schedule.marked) ||
              (filter === "Due" && c.schedule.due <= now) ||
              (filter === "Unseen" && !c.schedule.reps) ||
              (filter === "Reviewed" && c.schedule.reps > 0)),
        );
  const groups = new Map<string, Item[]>();
  for (const item of visible) {
    const key = JSON.stringify([item.domain, item.module]);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, selected, reading]);
  const setNav = (v: View) => {
    setView(v);
    setRevealed(false);
    setNote("");
  };
  function navigateDomain(d: string) {
    setDomain(d);
    setFilter("All concepts");
    setQuery("");
    setNav("library");
  }
  function openConcept(c: Item) {
    setSelected(c.id);
    setRevealed(false);
    setNav("detail");
  }
  function start(d = "All subjects", id?: string) {
    const candidates = sessionCards(allDue, newDone, d);
    setReading(!id && candidates[0]?.schedule.reps === 0);
    if (d !== "All subjects") setDomain(d);
    setSessionScope(d);
    setSessionCount(0);
    setSessionTotal(id ? 1 : candidates.length);
    setSelected(id || candidates[0]?.id || null);
    setRevealed(false);
    setNote("");
    setNav("review");
  }
  function next(candidates: Item[], exclude?: string) {
    if (sessionCount + 1 >= sessionTotal) {
      setSelected(null);
      setRevealed(false);
      setNote("");
      setSessionCount((v) => v + 1);
      return;
    }
    const q = queue(candidates, Date.now()).filter(
      (c) => c.id !== exclude && (sessionScope === "All subjects" || c.domain === sessionScope),
    );
    const nextDue =
      q.find((c) => c.schedule.reps > 0 || c.schedule.marked) ||
      q.find((c) => !c.schedule.reps && sessionCount + 1 < sessionTotal);
    setReading(nextDue?.schedule.reps === 0);
    setSelected(nextDue?.id || null);
    setRevealed(false);
    setNote("");
    setSessionCount((v) => v + 1);
  }
  type Responses = {
    rate: { item: Item; review: Review };
    mark: { item: Item };
    add: { items: Item[] };
    generate: { draft: Concept };
  };
  async function api<K extends keyof Responses>(
    body: { action: K } & Record<string, unknown>,
  ): Promise<Responses[K]> {
    const res = await fetch("/api/learning", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.status === 401) {
      window.location.replace("/");
      throw Error("Sign in again");
    }
    const info = await res.json();
    if (!res.ok) {
      const message = info && typeof info === "object" && "error" in info ? info.error : null;
      throw Error(typeof message === "string" ? message : "Could not save");
    }
    return info as Responses[K];
  }
  async function rate(r: Rating) {
    if (!current || !revealed || mutationLock.current || mode === "loading" || mode === "error") return;
    mutationLock.current = true;
    setBusy(true);
    try {
      const at = Date.now();
      const result =
        mode === "cloud"
          ? await api({ action: "rate", id: current.id, rating: r })
          : {
              item: { ...current, schedule: schedule(current.schedule, r, at) },
              review: { id: crypto.randomUUID(), cardId: current.id, rating: r, at },
            };
      const changed = items.map((c) => (c.id === current.id ? result.item : c));
      setData({ items: changed, history: [result.review, ...history] });
      setToast("Next review: " + formatInterval(current.schedule, r));
      next(changed, current.id);
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Error saving review");
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }
  async function mark(item: Item) {
    if (mutationLock.current || mode === "loading" || mode === "error") return;
    mutationLock.current = true;
    setBusy(true);
    try {
      const flag = !item.schedule.marked;
      const result =
        mode === "cloud"
          ? await api({ action: "mark", id: item.id, marked: flag })
          : {
              item: {
                ...item,
                schedule: {
                  ...item.schedule,
                  marked: flag,
                  due: flag ? Math.min(item.schedule.due, Date.now()) : item.schedule.due,
                },
              },
            };
      setData((d) => ({ ...d, items: d.items.map((i) => (i.id === item.id ? result.item : i)) }));
      setToast(flag ? "Priority marked — moved into your review queue" : "Priority cleared");
    } catch {
      setToast("Could not save priority");
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }
  const onReviewKey = useEffectEvent((e: KeyboardEvent) => {
    if (
      view !== "review" ||
      addOpen ||
      ["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName) ||
      !current
    )
      return;
    if (
      e.code === "Space" &&
      !revealed &&
      !e.repeat &&
      !(e.target as HTMLElement)?.closest("button,summary,a")
    ) {
      e.preventDefault();
      if (reading) setReading(false);
      else setRevealed(true);
    } else if (revealed && ["1", "2", "3", "4"].includes(e.key)) {
      e.preventDefault();
      rate(RATING[Number(e.key) - 1].id);
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", onReviewKey);
    return () => window.removeEventListener("keydown", onReviewKey);
  }, []);
  async function generate() {
    if (!topic.trim() || mutationLock.current) return;
    if (
      Object.entries(form).some(([k, v]) => !["domain", "module", "level"].includes(k) && v) &&
      !window.confirm("Replace the current unsaved card with a new draft?")
    )
      return;
    setFormError("");
    setDraftError("");
    mutationLock.current = true;
    setGenerating(true);
    setBusy(true);
    try {
      const { draft } = await api({ action: "generate", topic });
      setForm(draft);
      setToast("Draft ready. Check the answer and solution before saving.");
    } catch (e) {
      setDraftError(e instanceof Error ? e.message : "Unable to generate a draft.");
    } finally {
      mutationLock.current = false;
      setGenerating(false);
      setBusy(false);
    }
  }
  async function add() {
    if (mutationLock.current || mode === "loading" || mode === "error") return;
    setFormError("");
    mutationLock.current = true;
    setBusy(true);
    try {
      const draft = importMode ? JSON.parse(raw) : [form];
      const list = Array.isArray(draft) ? draft : [draft];
      if (list.length < 1 || list.length > 40) throw Error("Add between 1 and 40 concepts.");
      list.forEach(validateConcept);
      const result =
        mode === "cloud"
          ? await api({ action: "add", concepts: list })
          : { items: list.map(validateConcept).map((c) => ({ ...c, schedule: newSchedule() })) };
      setData((d) => ({ ...d, items: [...d.items, ...result.items] }));
      setAddOpen(false);
      setRaw("");
      setDraftError("");
      setTopic("");
      setForm({
        ...form,
        title: "",
        question: "",
        answer: "",
        explanation: "",
        example: "",
        exercise: "",
        solution: "",
      });
      navigateDomain(result.items[0].domain);
      setToast(result.items.length + " concept" + (result.items.length === 1 ? "" : "s") + " added.");
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Invalid input");
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "anki-learning-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }
  const prompt =
    "Create 5 accurate first-principles active recall cards about [TOPIC]. Use beginner-friendly, rigorous explanations. Return ONLY a JSON array with fields title, domain, module, level (1–3), question, answer, explanation, example, exercise, solution. Include a solvable practical exercise and its solution for each. Avoid duplicates.";
  function copyPrompt() {
    navigator.clipboard
      .writeText(prompt)
      .then(() => setToast("Prompt copied. Ask ChatGPT, then import the JSON."))
      .catch(() => setToast("Clipboard unavailable. Use the prompt in the import panel."));
  }
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const t = now - (6 - i) * 86400000;
    return {
      label: new Date(t).toLocaleDateString("en-GB", { weekday: "short", timeZone: "Asia/Dubai" }),
      count: history.filter((h) => day(h.at) === day(t)).length,
    };
  });
  const streak = (() => {
    let s = 0,
      t = now;
    if (!history.some((h) => day(h.at) === day(t))) t -= 86400000;
    while (s < 365 && history.some((h) => day(h.at) === day(t))) {
      s++;
      t -= 86400000;
    }
    return s;
  })();
  const cloudLabel =
    mode === "cloud"
      ? "Synced to cloud"
      : mode === "loading"
        ? "Connecting…"
        : mode === "local"
          ? "Local progress only"
          : "Sync unavailable";
  const activeTab = view === "detail" ? "library" : view === "review" ? "today" : view;
  return (
    <div className="shell">
      <header className="topbar">
        <button className="brand" aria-label="Anki home" onClick={() => setNav("today")}>
          <span className="book-mark" aria-hidden="true" />
          Anki
        </button>
        <nav aria-label="Main">
          {NAV.map(({ id, name }) => (
            <button
              key={id}
              aria-current={activeTab === id ? "page" : undefined}
              onClick={() => (id === "library" ? navigateDomain("All subjects") : setNav(id))}
            >
              {name}
            </button>
          ))}
        </nav>
        <div className="top-actions">
          <label className="appearance" title="Appearance">
            <select
              aria-label="Appearance"
              data-appearance-picker=""
              ref={(node) => {
                if (node) node.value = document.documentElement.dataset.appearance || "system";
              }}
            >
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <button
            className="icon-btn"
            title="Search concepts"
            aria-label="Search concepts"
            onClick={() => {
              navigateDomain("All subjects");
              setTimeout(() => document.getElementById("library-search")?.focus(), 0);
            }}
          >
            <Search size={20} />
          </button>
          <button
            className="secondary"
            aria-label="New concept"
            onClick={() => {
              setFormError("");
              setImportMode(false);
              setAddOpen(true);
            }}
          >
            <Plus size={17} />
            <span>New concept</span>
          </button>
        </div>
      </header>
      <main>
        {mode === "error" && (
          <div className="notice">
            Cloud storage could not be reached. Reviews won’t be recorded until sync is restored.{" "}
            <button onClick={() => setRevision((x) => x + 1)}>Retry</button>
          </div>
        )}
        {mode === "local" && (
          <div className="notice">
            You are using a browser-local session.{" "}
            <a href="/signin-with-chatgpt?return_to=/" target="_top">
              Sign in
            </a>{" "}
            for cloud sync. Local reviews won’t automatically transfer.
          </div>
        )}
        <div className={"content " + (view === "review" ? "review-content" : "")}>
          {view === "today" && (
            <>
              <section className="today">
                <p className="date-label">{dateText}</p>
                <h1>
                  Good to see you, Husam.
                  <br />
                  {mode === "loading" ? (
                    "Finding your cards…"
                  ) : mode === "error" ? (
                    "Your library is offline."
                  ) : available.length ? (
                    <>
                      You have{" "}
                      <span className="underlined">
                        {available.length} {available.length === 1 ? "card" : "cards"}
                      </span>{" "}
                      to&nbsp;{reviewDue.length ? "review" : "study"}.
                    </>
                  ) : (
                    "You’re all caught up."
                  )}
                </h1>
                <div className="review-actions">
                  <button
                    className="primary"
                    disabled={mode === "loading" || mode === "error"}
                    onClick={() => (available.length ? start() : navigateDomain("All subjects"))}
                  >
                    {available.length
                      ? reviewDue.length
                        ? "Start review"
                        : "Start learning"
                      : "Explore library"}{" "}
                    <ArrowRight size={22} />
                  </button>
                  {(mode === "local" || mode === "cloud") && (
                    <span>
                      {[
                        reviewDue.length > 0 && reviewDue.length + " due",
                        available.length > reviewDue.length && available.length - reviewDue.length + " new",
                        available.length > 0 && "about " + Math.ceil(available.length * 1.5) + " min",
                        todayHistory.length > 0 && todayHistory.length + " reviewed today",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  )}
                </div>
              </section>
              <section className="explore" aria-labelledby="subject-heading">
                <h2 id="subject-heading">Explore by subject</h2>
                <div className="subjects">
                  {subjects.map((s) => (
                    <button key={s} onClick={() => navigateDomain(s)}>
                      <span>{s}</span>
                      <SubjectDrawing name={s} />
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}
          {view === "library" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>{path ? path.domain : "Library"}</h1>
                </div>
                <button
                  className="secondary"
                  onClick={() => {
                    setFormError("");
                    setImportMode(true);
                    setAddOpen(true);
                  }}
                >
                  <Download size={16} /> Import concepts
                </button>
              </div>
              <div className="library-toolbar">
                <label className="search-field">
                  <Search size={19} />
                  <input
                    id="library-search"
                    aria-label="Search library"
                    placeholder="Search concepts or topics…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <select
                  className="subject-picker"
                  aria-label="Subject"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                >
                  {["All subjects", ...subjects].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <label className="select-wrap">
                  <ListFilter size={16} />
                  <select
                    aria-label="Filter by review status"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    {["All concepts", "Marked", "Due", "Unseen", "Reviewed"].map((s) => (
                      <option value={s} key={s}>
                        {s === "Marked" ? "Marked (" + marked + ")" : s}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {showPath && path && (
                <section className="course" aria-label="Learning path">
                  <div className="course-summary">
                    <div>
                      <p className="eyebrow">
                        {studied} of {lessons.length} lessons reviewed
                      </p>
                      <h2>
                        {subjectQueue.length
                          ? subjectQueue[0].title
                          : studied < lessons.length
                            ? "Today’s new cards are done."
                            : "You’re up to date."}
                      </h2>
                    </div>
                    {subjectQueue.length > 0 && (
                      <button
                        className="primary"
                        disabled={mode === "loading" || mode === "error"}
                        onClick={() => start(domain)}
                      >
                        {subjectQueue[0].schedule.reps
                          ? "Review due"
                          : studied
                            ? "Continue learning"
                            : "Start learning"}
                        <ArrowRight size={18} />
                      </button>
                    )}
                  </div>
                  <details key={domain}>
                    <summary>Course outline · {path.modules.length} modules</summary>
                    <ol>
                      {path.modules.map((m, i) => (
                        <li key={m.name}>
                          <button
                            onClick={() => {
                              const target = document.getElementById("unit-" + m.cards[0].id);
                              target?.focus({ preventScroll: true });
                              target?.scrollIntoView();
                            }}
                          >
                            <span>
                              {i + 1}. {m.name}
                            </span>
                            <small>
                              {stages[m.level - 1]} · {m.cards.filter((c) => reviewed.has(c.id)).length} of{" "}
                              {m.cards.length} reviewed
                            </small>
                          </button>
                          <p>{m.goal}</p>
                          {m.checkpoint && <Checkpoint id={m.cards[m.cards.length - 1].id} />}
                        </li>
                      ))}
                    </ol>
                    <a className="text-button" href={path.reading.url} target="_blank" rel="noreferrer">
                      {path.reading.title} <ArrowUpRight size={15} />
                    </a>
                  </details>
                </section>
              )}
              {!showPath && (
                <div className="library-summary">
                  <span>
                    {visible.length} {visible.length === 1 ? "concept" : "concepts"}{" "}
                    {domain !== "All subjects" ? "in " + domain : "across your subjects"}
                  </span>
                  <button
                    className="text-button"
                    onClick={() => start(domain)}
                    disabled={!subjectQueue.length || mode === "loading" || mode === "error"}
                  >
                    {domain === "All subjects" ? "Study all subjects" : "Study subject"}{" "}
                    <ChevronRight size={15} />
                  </button>
                </div>
              )}
              {visible.length === 0 ? (
                <div className="empty">
                  <Search size={28} />
                  <h3>No matching concepts</h3>
                  <p>Try another search or filter, or add a concept.</p>
                </div>
              ) : (
                Array.from(groups, ([k, list]) => {
                  const course = paths.find((p) => p.domain === list[0].domain);
                  const unit = course?.modules.findIndex((m) => m.name === list[0].module) ?? -1;
                  return (
                    <section key={k} id={"unit-" + list[0].id} tabIndex={-1} className="module">
                      <div className="module-heading">
                        <SubjectDrawing name={list[0].domain} />
                        <div>
                          <h2>{list[0].module}</h2>
                          <span>
                            {unit >= 0 && (
                              <>
                                Module {unit + 1} · {stages[list[0].level - 1]} ·{" "}
                              </>
                            )}
                            {domain === "All subjects" && <>{list[0].domain} · </>}
                            {showPath && unit >= 0 && course
                              ? `${course.modules[unit].cards.filter((c) => reviewed.has(c.id)).length} of ${course.modules[unit].cards.length} reviewed`
                              : `${list.length} ${list.length === 1 ? "concept" : "concepts"}`}
                          </span>
                        </div>
                      </div>
                      {list.map((c) => (
                        <div className="concept-row" key={c.id}>
                          <button className="concept-main" onClick={() => openConcept(c)}>
                            <div>
                              <strong>{c.title}</strong>
                              <small>{c.question}</small>
                            </div>
                            <span className="level-tag">
                              {stepById.has(c.id) ? "Lesson " + stepById.get(c.id) : stages[c.level - 1]}
                            </span>
                            <span className={"due-tag " + (c.schedule.due <= now ? "due" : "")}>
                              {dateLabel(c.schedule.due)}
                            </span>
                          </button>
                          <button
                            className={"icon-btn mark " + (c.schedule.marked ? "marked" : "")}
                            aria-label={(c.schedule.marked ? "Unmark " : "Prioritize ") + c.title}
                            onClick={() => mark(c)}
                          >
                            <Flag size={17} fill={c.schedule.marked ? "currentColor" : "none"} />
                          </button>
                          <button
                            className="icon-btn"
                            aria-label={"Open " + c.title}
                            onClick={() => openConcept(c)}
                          >
                            <ChevronRight size={19} />
                          </button>
                        </div>
                      ))}
                    </section>
                  );
                })
              )}
            </>
          )}
          {view === "detail" && current && (
            <>
              <button className="back" onClick={() => setNav("library")}>
                <ChevronLeft size={17} /> Back to library
              </button>
              <div className="detail-heading">
                <div>
                  <div className="eyebrow">
                    {current.domain} / {current.module}
                    {step && " · Lesson " + step}
                  </div>
                  <h1>{current.title}</h1>
                  <p>{current.question}</p>
                </div>
                <div className="detail-actions">
                  <button
                    className={"secondary " + (current.schedule.marked ? "is-marked" : "")}
                    onClick={() => mark(current)}
                  >
                    <Flag size={17} />
                    {current.schedule.marked ? "Marked" : "Prioritize"}
                  </button>
                  <button className="primary" onClick={() => start(current.domain, current.id)}>
                    Recall now
                  </button>
                </div>
              </div>
              <div className="detail-grid">
                <section className="detail-card">
                  <Lesson key={current.id} item={current} />
                  {nextLesson && (
                    <button className="text-button next-lesson" onClick={() => openConcept(nextLesson)}>
                      Next lesson · {nextLesson.title} <ArrowRight size={17} />
                    </button>
                  )}
                </section>
                <aside className="detail-side">
                  <h3>Review details</h3>
                  <dl>
                    <dt>Next review</dt>
                    <dd>{dateLabel(current.schedule.due)}</dd>
                    <dt>Attempts</dt>
                    <dd>{current.schedule.reps}</dd>
                    <dt>Recall interval</dt>
                    <dd>
                      {current.schedule.interval
                        ? current.schedule.interval < 1 / 24
                          ? Math.round(current.schedule.interval * 1440) + " minutes"
                          : current.schedule.interval < 1
                            ? Math.round(current.schedule.interval * 24) + " hours"
                            : current.schedule.interval + " days"
                        : "Not reviewed yet"}
                    </dd>
                    <dt>Difficulty</dt>
                    <dd>
                      {current.level === 1 ? "Foundation" : current.level === 2 ? "Intermediate" : "Advanced"}
                    </dd>
                  </dl>
                  {current.prerequisites?.length ? (
                    <>
                      <h3>Prerequisites</h3>
                      {current.prerequisites.map((id) => {
                        const c = items.find((x) => x.id === id);
                        return c ? (
                          <button className="prereq" key={id} onClick={() => openConcept(c)}>
                            {c.title}
                            <ChevronRight size={15} />
                          </button>
                        ) : null;
                      })}
                    </>
                  ) : null}
                </aside>
              </div>
            </>
          )}
          {view === "review" && (
            <>
              <div className="review-top">
                <button className="back" onClick={() => setNav(returnView)}>
                  <ChevronLeft size={17} /> End session
                </button>
                <span aria-live="polite">
                  {sessionCount} of {sessionTotal} reviewed
                </span>
              </div>
              <div className="session-progress">
                <div
                  style={{ width: Math.min(100, (sessionCount / Math.max(sessionTotal, 1)) * 100) + "%" }}
                />
              </div>
              {current ? (
                <section className="review-card">
                  <div className="review-card-top">
                    <div className="eyebrow">
                      <SubjectDrawing name={current.domain} />
                      {current.domain} <span>/</span> {current.module}
                    </div>
                    <button
                      className={"icon-btn mark " + (current.schedule.marked ? "marked" : "")}
                      aria-label="Toggle priority"
                      title="Toggle priority"
                      onClick={() => mark(current)}
                    >
                      <Flag size={19} fill={current.schedule.marked ? "currentColor" : "none"} />
                    </button>
                  </div>
                  <div className="question">
                    {step && (
                      <p className="lesson-step">
                        Lesson {step} · {stages[current.level - 1]}
                      </p>
                    )}
                    <h1>{current.question}</h1>
                    {reading && (
                      <div className="first-read">
                        <Lesson item={current} key={current.id} exercise={false} />
                        {current.prerequisites?.map((id) => {
                          const prep = items.find((c) => c.id === id);
                          return (
                            prep &&
                            !prep.schedule.reps && (
                              <details key={id} className="background-reading">
                                <summary>Background · {prep.title}</summary>
                                <p>{prep.answer}</p>
                                <p>{prep.example}</p>
                              </details>
                            )
                          );
                        })}
                        <button className="primary" onClick={() => setReading(false)}>
                          Try from memory <ArrowRight size={18} />
                        </button>
                      </div>
                    )}
                    {!reading && !revealed && (
                      <>
                        <textarea
                          aria-label="Your recall notes (optional)"
                          className="recall-notes"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder="Explain it in your own words (optional)…"
                        />
                        <div className="reveal-row">
                          <button className="primary reveal-button" onClick={() => setRevealed(true)}>
                            Reveal answer
                          </button>
                          <span className="key-hint">
                            <kbd>Space</kbd> to reveal
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                  {revealed && (
                    <>
                      <Lesson key={current.id} item={current} />
                      <div className="rating-area">
                        <h3>How well did you remember?</h3>
                        <p>Be honest. The next review is based on your rating.</p>
                        <div className="ratings">
                          {RATING.map((r, i) => (
                            <button
                              key={r.id}
                              className={"rating " + r.id}
                              disabled={busy || mode === "loading" || mode === "error"}
                              onClick={() => rate(r.id)}
                            >
                              <strong>{r.name}</strong>
                              <span>{formatInterval(current.schedule, r.id)}</span>
                              <small>
                                <kbd>{i + 1}</kbd> {r.sub}
                              </small>
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </section>
              ) : (
                <section className="empty session-end">
                  <div className="check-circle">
                    <Check size={32} />
                  </div>
                  <h1>Session complete.</h1>
                  <p>
                    You reviewed {sessionCount} {sessionCount === 1 ? "concept" : "concepts"}. The next
                    reviews are scheduled automatically.
                  </p>
                  <button className="primary" onClick={() => setNav(returnView)}>
                    {sessionScope === "All subjects" ? "Back to today" : "Back to library"}
                  </button>
                  {sessionCards(allDue, newDone, sessionScope).length > 0 && (
                    <button className="text-button" onClick={() => start(sessionScope)}>
                      Start another session
                    </button>
                  )}
                </section>
              )}
            </>
          )}
          {view === "progress" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>Progress</h1>
                </div>
                <button className="secondary" onClick={download}>
                  <Download size={16} /> Export backup
                </button>
              </div>
              <div className="metrics">
                <div className="metric">
                  <span className="metric-label">Total reviews</span>
                  <strong>{history.length}</strong>
                  <small>All recorded attempts</small>
                </div>
                <div className="metric">
                  <span className="metric-label">Learning streak</span>
                  <strong>
                    {streak}
                    <span> {streak === 1 ? "day" : "days"}</span>
                  </strong>
                  <small>Consecutive review days (Dubai)</small>
                </div>
                <div className="metric">
                  <span className="metric-label">Concepts explored</span>
                  <strong>
                    {known}
                    <span> / {items.length}</span>
                  </strong>
                  <small>At least one review</small>
                </div>
                <div className="metric">
                  <span className="metric-label">Good / Easy recall</span>
                  <strong>
                    {history.length
                      ? Math.round(
                          (history.filter((r) => r.rating === "good" || r.rating === "easy").length /
                            history.length) *
                            100,
                        )
                      : 0}
                    %
                  </strong>
                  <small>Based on your ratings</small>
                </div>
              </div>
              <div className="progress-grid">
                <section className="panel">
                  <h2>Review activity</h2>
                  <p>Last seven days</p>
                  <div className="bar-chart">
                    {last7.map((d, i) => (
                      <div className="bar-column" key={i}>
                        <strong>{d.count}</strong>
                        <div className="bar-track">
                          <div
                            style={{
                              height:
                                Math.max(2, (d.count / Math.max(1, ...last7.map((x) => x.count))) * 100) +
                                "%",
                            }}
                          />
                        </div>
                        <small>{d.label}</small>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="panel">
                  <h2>Understanding by subject</h2>
                  <p>Concepts reviewed at least once</p>
                  {subjects.map((s) => {
                    const cards = items.filter((i) => i.domain === s),
                      n = cards.filter((i) => i.schedule.reps > 0).length;
                    return (
                      <div className="progress-row" key={s}>
                        <span>{s}</span>
                        <div className="subject-progress">
                          <div style={{ width: (n / Math.max(1, cards.length)) * 100 + "%" }} />
                        </div>
                        <small>
                          {n}/{cards.length}
                        </small>
                      </div>
                    );
                  })}
                </section>
              </div>
              <section className="panel recent">
                <h2>Recent reviews</h2>
                {history.length === 0 ? (
                  <p>No reviews yet. Start your first session.</p>
                ) : (
                  history.slice(0, 12).map((h) => (
                    <div className="history-row" key={h.id}>
                      <span>{items.find((c) => c.id === h.cardId)?.title || h.cardId}</span>
                      <span className={"history-rating " + h.rating}>{h.rating}</span>
                      <small>
                        {new Date(h.at).toLocaleString("en-GB", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "Asia/Dubai",
                        })}
                      </small>
                    </div>
                  ))
                )}
              </section>
            </>
          )}
          {view === "mission" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">Learning mission</div>
                  <h1>
                    Understand how things work, <br />{" "}
                    <span className="underlined">from first principles.</span>
                  </h1>
                </div>
              </div>
              <div className="mission-grid">
                {[
                  {
                    I: Brain,
                    title: "First principles",
                    body: "Ask why it exists, what assumptions it needs, and what happens when those assumptions change. Explain it without jargon before moving deeper.",
                  },
                  {
                    I: BookOpen,
                    title: "Active recall",
                    body: "Close your notes. Retrieve the explanation, formula, or implementation from memory before checking. Recognition isn't understanding.",
                  },
                  {
                    I: Clock3,
                    title: "Spaced repetition",
                    body: "Revisit weak concepts sooner and strong concepts later. Rate each attempt honestly so the next review comes at the right time.",
                  },
                  {
                    I: Code2,
                    title: "Learn by doing",
                    body: "Write the code, derive the equation, build the robot, solve a new problem, draw the system and test its assumptions.",
                  },
                ].map(({ I, title, body }) => (
                  <section className="panel" key={title}>
                    <I size={24} />
                    <h2>{title}</h2>
                    <p>{body}</p>
                  </section>
                ))}
              </div>
              <section className="panel">
                <h2>The daily loop</h2>
                <ol className="mission-list">
                  <li>Review what’s due and recall before revealing.</li>
                  <li>Study one foundational gap.</li>
                  <li>Solve a problem or build a practical example.</li>
                  <li>Prioritize difficult concepts and introduce new material.</li>
                  <li>Connect the idea to another area of knowledge.</li>
                </ol>
                {process.env.NEXT_PUBLIC_NOTION_MISSION_URL && (
                  <a
                    className="text-button"
                    target="_blank"
                    rel="noreferrer"
                    href={process.env.NEXT_PUBLIC_NOTION_MISSION_URL}
                  >
                    Open full mission in Notion <ArrowUpRight size={15} />
                  </a>
                )}
              </section>
              <section className="panel">
                <h2>Ask for new content whenever you’re curious.</h2>
                <p>
                  Use New concept to draft a card with AI, check it and add it to your library. You can also
                  copy the generation prompt, ask ChatGPT, then import its JSON into the app.
                </p>
                <button className="secondary" onClick={copyPrompt}>
                  <Command size={16} /> Copy generation prompt
                </button>
              </section>
            </>
          )}
        </div>
      </main>
      <footer className="account">
        <span>
          <span className={"sync-dot " + mode} />
          {cloudLabel}
        </span>
        {mode === "cloud" && process.env.NODE_ENV === "production" && (
          <a href="/password">Set or change password</a>
        )}
        {mode === "cloud" && (
          <form
            method="post"
            action={process.env.NODE_ENV === "production" ? "/logout" : "/signout-with-chatgpt?return_to=/"}
          >
            <button type="submit">
              <LogOut size={15} /> Sign out
            </button>
          </form>
        )}
      </footer>
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
          <button className="icon-btn" aria-label="Dismiss notification" onClick={() => setToast("")}>
            <X size={16} />
          </button>
        </div>
      )}
      <Dialog
        open={addOpen}
        onOpenChange={(open) => {
          if (!busy) setAddOpen(open);
        }}
      >
        <DialogContent className="modal" showCloseButton={false}>
          <div className="modal-heading">
            <div>
              <DialogTitle>New concept</DialogTitle>
              <DialogDescription>Write a card, draft one with AI, or import a batch.</DialogDescription>
            </div>
            <button
              className="icon-btn"
              aria-label="Close dialog"
              disabled={busy}
              onClick={() => setAddOpen(false)}
            >
              <X size={22} />
            </button>
          </div>
          <div className="modal-tabs">
            <button
              aria-pressed={!importMode}
              disabled={busy}
              onClick={() => {
                setImportMode(false);
                setFormError("");
              }}
            >
              Create concept
            </button>
            <button
              aria-pressed={importMode}
              disabled={busy}
              onClick={() => {
                setImportMode(true);
                setFormError("");
              }}
            >
              Import JSON
            </button>
          </div>
          {importMode ? (
            <>
              <div className="import-help">
                <Sparkles size={20} />
                <div>
                  <strong>Learn anything on demand</strong>
                  <p>Ask ChatGPT using the prompt below, then paste its JSON output here.</p>
                  <button className="text-button" onClick={copyPrompt}>
                    Copy generation prompt
                  </button>
                </div>
              </div>
              <label>
                JSON array
                <textarea
                  rows={12}
                  placeholder={
                    '[{"title":"…","domain":"Mathematics","module":"Foundations","question":"…","answer":"…","explanation":"…","example":"…","exercise":"…","solution":"…"}]'
                  }
                  value={raw}
                  onChange={(e) => setRaw(e.target.value)}
                />
              </label>
            </>
          ) : (
            <>
              {mode === "cloud" && process.env.NODE_ENV === "production" && (
                <form
                  className="ai-draft"
                  onSubmit={(e) => {
                    e.preventDefault();
                    generate();
                  }}
                >
                  <label htmlFor="topic">Draft with AI</label>
                  <div>
                    <input
                      id="topic"
                      value={topic}
                      onChange={(e) => {
                        setDraftError("");
                        setTopic(e.target.value);
                      }}
                      disabled={busy}
                      maxLength={200}
                      placeholder="e.g. Why do gears multiply torque?"
                    />
                    <button className="secondary" disabled={busy || !topic.trim()}>
                      <Sparkles size={16} />
                      {generating ? "Drafting…" : "Generate"}
                    </button>
                  </div>
                  <small>
                    Only the topic goes to Cloudflare Workers AI. Check the draft before you save it.
                  </small>
                  {draftError && (
                    <div className="form-error" role="alert">
                      {draftError}
                    </div>
                  )}
                </form>
              )}
              <fieldset className="concept-fields" disabled={busy}>
                <label>
                  Concept title
                  <input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Why does a gradient point uphill?"
                  />
                </label>
                <div className="form-grid">
                  <label>
                    Subject
                    <input
                      list="subjects"
                      value={form.domain}
                      onChange={(e) => setForm({ ...form, domain: e.target.value })}
                    />
                    <datalist id="subjects">
                      {subjects.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </datalist>
                  </label>
                  <label>
                    Layer / module
                    <input
                      value={form.module}
                      onChange={(e) => setForm({ ...form, module: e.target.value })}
                    />
                  </label>
                </div>
                <label>
                  Difficulty
                  <select
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: Number(e.target.value) })}
                  >
                    <option value={1}>Foundation</option>
                    <option value={2}>Intermediate</option>
                    <option value={3}>Advanced</option>
                  </select>
                </label>
                {(
                  [
                    ["question", "Recall question", "What should I be able to explain?"],
                    ["answer", "Core answer", "A precise, short answer."],
                    ["explanation", "First-principles explanation", "Why and how does it work?"],
                    ["example", "Real-world example", "Connect it to something concrete."],
                    ["exercise", "Learn-by-doing exercise", "A problem, derivation, or coding challenge."],
                    ["solution", "Exercise solution", "Explain the reasoning."],
                  ] as const
                ).map(([k, l, p]) => (
                  <label key={k}>
                    {l}
                    <textarea
                      rows={2}
                      value={form[k]}
                      placeholder={p}
                      onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                    />
                  </label>
                ))}
              </fieldset>
            </>
          )}
          {formError && (
            <div className="form-error" role="alert">
              {formError}
            </div>
          )}
          <div className="modal-footer">
            <button className="secondary" disabled={busy} onClick={() => setAddOpen(false)}>
              Cancel
            </button>
            <button
              className="primary"
              disabled={busy || mode === "loading" || mode === "error"}
              onClick={add}
            >
              {generating ? "Drafting…" : busy ? "Saving…" : importMode ? "Import concepts" : "Add concept"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
export default App;
