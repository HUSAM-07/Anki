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
  Plus,
  Search,
  Layers3,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Kbd } from "@/components/ui/kbd";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Library, Priority, Checkpoint, SubjectIndex, dateLabel } from "./course-library";
import { AppearanceMenu, Hint, QuickSearch } from "./study-controls";
import { ConceptEditor } from "./concept-editor";
import { CardDrawing } from "./doodles";
import { SubjectDrawing } from "./doodles";
import {
  domains,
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
          <button
            className="text-button"
            aria-expanded={solution}
            aria-controls={"solution-" + item.id}
            onClick={() => setSolution(!solution)}
          >
            {solution ? "Hide solution" : "Reveal solution"}{" "}
            <ChevronDown size={14} className={solution ? "rotate" : ""} />
          </button>
          <div id={"solution-" + item.id} className="solution" hidden={!solution}>
            {item.solution}
          </div>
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
    [tab, setTab] = useState("create"),
    [searchOpen, setSearchOpen] = useState(false),
    [focusId, setFocusId] = useState<string>(),
    [syncError, setSyncError] = useState(""),
    [sessionCount, setSessionCount] = useState(0),
    [sessionTotal, setSessionTotal] = useState(0),
    [sessionScope, setSessionScope] = useState("All subjects"),
    [note, setNote] = useState(""),
    [now, setNow] = useState(() => Date.now()),
    [revision, setRevision] = useState(0);
  const [searchOpener, setSearchOpener] = useState<HTMLElement | null>(null);
  function showSearch() {
    setSearchOpener(document.activeElement as HTMLElement);
    setSearchOpen(true);
  }
  const ready = mode === "cloud" || mode === "local";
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
  const current = items.find((c) => c.id === selected);
  const step = current && stepById.get(current.id);
  const nextLesson =
    step && current
      ? items.find((c) => c.domain === current.domain && stepById.get(c.id) === step + 1)
      : undefined;
  const returnView = sessionScope === "All subjects" ? "today" : "library";
  const known = items.filter((c) => c.schedule.reps > 0).length;
  const dateText = new Date(now).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Dubai",
  });
  const subjects = Array.from(new Set([...domains.map((x) => x.name), ...items.map((x) => x.domain)]));
  useEffect(() => {
    if (view === "library" && focusId) {
      const button = document.getElementById("lesson-" + focusId);
      if (button) {
        button.focus({ preventScroll: true });
        button.scrollIntoView({ block: "center" });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [view, selected, reading, focusId]);
  const setNav = (v: View) => {
    setView(v);
    setRevealed(false);
    setNote("");
  };
  function navigateDomain(d: string) {
    setFocusId(undefined);
    setDomain(d);
    setSearchOpen(false);
    setFilter("All concepts");
    setQuery("");
    setNav("library");
  }
  function openConcept(c: Item) {
    setSearchOpen(false);
    setFocusId(c.id);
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
      setSyncError("");
      toast.success("Next review in " + formatInterval(current.schedule, r));
      next(changed, current.id);
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : "Error saving review");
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
      setSyncError("");
      toast.success(flag ? "Moved to the front of your queue" : "Priority cleared");
    } catch {
      setSyncError("Could not save priority. Try again.");
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }
  const onReviewKey = useEffectEvent((e: KeyboardEvent) => {
    if (
      e.defaultPrevented ||
      e.isComposing ||
      e.repeat ||
      (e.target as HTMLElement)?.closest("[role=menu],[role=listbox],[role=dialog],[role=alertdialog]")
    )
      return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && !addOpen) {
      e.preventDefault();
      if (!searchOpen) showSearch();
      return;
    }
    if (
      searchOpen ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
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
  async function generate(topic: string) {
    if (mutationLock.current) throw Error("Please wait for the current save to finish.");
    mutationLock.current = true;
    setBusy(true);
    try {
      return (await api({ action: "generate", topic })).draft;
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }
  async function add(draft: unknown) {
    if (mutationLock.current || !ready) throw Error("Please wait for the library to sync.");
    mutationLock.current = true;
    setBusy(true);
    try {
      const list = Array.isArray(draft) ? draft : [draft];
      if (list.length < 1 || list.length > 40) throw Error("Add between 1 and 40 concepts.");
      list.forEach(validateConcept);
      const result =
        mode === "cloud"
          ? await api({ action: "add", concepts: list })
          : { items: list.map(validateConcept).map((c) => ({ ...c, schedule: newSchedule() })) };
      setData((d) => ({ ...d, items: [...d.items, ...result.items] }));
      setAddOpen(false);
      navigateDomain(result.items[0].domain);
      setFilter("Personal");
      if (result.items.some((c) => c.domain !== result.items[0].domain)) setDomain("All subjects");
      toast.success(result.items.length + " concept" + (result.items.length === 1 ? "" : "s") + " added.");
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
      .then(() => toast.success("Prompt copied. Ask ChatGPT, then import the JSON."))
      .catch(() => toast.error("Unable to copy. Check your clipboard permissions."));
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
    <TooltipProvider delayDuration={400}>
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
            <AppearanceMenu />
            <Hint
              label={
                <>
                  Search concepts <Kbd>⌘ K</Kbd> / <Kbd>Ctrl K</Kbd>
                </>
              }
            >
              <Button
                variant="ghost"
                size="icon-lg"
                aria-label="Search concepts"
                aria-keyshortcuts="Meta+K Control+K"
                onClick={showSearch}
              >
                <Search />
              </Button>
            </Hint>
            <Button
              variant="secondary"
              aria-label="New concept"
              onClick={() => {
                setTab("create");
                setAddOpen(true);
              }}
            >
              <Plus data-icon="inline-start" />
              <span>New concept</span>
            </Button>
          </div>
        </header>
        <main>
          {mode === "error" && (
            <Alert variant="destructive">
              <AlertDescription>
                Cloud storage could not be reached. Reviews won’t be recorded until sync is restored.
                <Button variant="outline" onClick={() => setRevision((x) => x + 1)}>
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {mode === "local" && (
            <Alert>
              <AlertDescription>
                <p>
                  You are using a browser-local session.{" "}
                  <a href="/signin-with-chatgpt?return_to=/" target="_top">
                    Sign in
                  </a>{" "}
                  for cloud sync. Local reviews won’t automatically transfer.
                </p>
              </AlertDescription>
            </Alert>
          )}
          {syncError && (
            <Alert variant="destructive">
              <AlertDescription>
                {syncError}
                <Button variant="outline" onClick={() => setSyncError("")}>
                  Dismiss
                </Button>
              </AlertDescription>
            </Alert>
          )}
          <div className={cn("content", view === "review" && "review-content")}>
            {view === "today" && (
              <>
                <section className="today">
                  <CardDrawing />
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
                    <Button
                      size="lg"
                      disabled={!ready}
                      onClick={() => (available.length ? start() : navigateDomain("All subjects"))}
                    >
                      {available.length
                        ? reviewDue.length
                          ? "Start review"
                          : "Start learning"
                        : "Explore library"}{" "}
                      <ArrowRight data-icon="inline-end" />
                    </Button>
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
                  <div className="section-title">
                    <h2 id="subject-heading">Explore by subject</h2>
                    <Button variant="ghost" size="sm" onClick={() => navigateDomain("All subjects")}>
                      <Layers3 data-icon="inline-start" /> Browse all <ArrowRight data-icon="inline-end" />
                    </Button>
                  </div>
                  <SubjectIndex items={items} subjects={subjects} openSubject={navigateDomain} />
                </section>
              </>
            )}
            {view === "library" && (
              <Library
                items={items}
                subjects={subjects}
                domain={domain}
                query={query}
                filter={filter}
                setDomain={(name) => {
                  setFocusId(undefined);
                  setDomain(name);
                }}
                setQuery={setQuery}
                setFilter={setFilter}
                openSubject={navigateDomain}
                openConcept={openConcept}
                mark={mark}
                now={now}
                start={() => start(domain)}
                next={subjectQueue[0]}
                disabled={!ready || busy}
                openImport={() => {
                  setTab("import");
                  setAddOpen(true);
                }}
                focusId={focusId}
              />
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
                    <Button
                      variant="outline"
                      aria-pressed={current.schedule.marked}
                      disabled={busy || !ready}
                      onClick={() => mark(current)}
                    >
                      <Flag
                        data-icon="inline-start"
                        fill={current.schedule.marked ? "currentColor" : "none"}
                      />
                      {current.schedule.marked ? "Marked" : "Prioritize"}
                    </Button>
                    <Button disabled={!ready || busy} onClick={() => start(current.domain, current.id)}>
                      Recall now
                    </Button>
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
                        {current.level === 1
                          ? "Foundation"
                          : current.level === 2
                            ? "Intermediate"
                            : "Advanced"}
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
                <Progress
                  className="session-progress"
                  aria-label="Session progress"
                  value={Math.min(100, (sessionCount / Math.max(sessionTotal, 1)) * 100)}
                />
                {current ? (
                  <section className="review-card">
                    <div className="review-card-top">
                      <div className="eyebrow">
                        <SubjectDrawing name={current.domain} />
                        {current.domain} <span>/</span> {current.module}
                      </div>
                      <Priority card={current} mark={mark} disabled={!ready || busy} />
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
                          <Button size="lg" onClick={() => setReading(false)}>
                            Try from memory <ArrowRight data-icon="inline-end" />
                          </Button>
                        </div>
                      )}
                      {!reading && !revealed && (
                        <>
                          <Textarea
                            aria-label="Your recall notes (optional)"
                            className="recall-notes"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Explain it in your own words (optional)…"
                          />
                          <div className="reveal-row">
                            <Button size="lg" onClick={() => setRevealed(true)}>
                              Reveal answer
                            </Button>
                            <span className="key-hint">
                              <Kbd>Space</Kbd> to reveal
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                    {revealed && (
                      <>
                        {note.trim() && (
                          <section className="recall-comparison">
                            <h2 className="eyebrow">Your answer</h2>
                            <p>{note}</p>
                          </section>
                        )}
                        <Lesson key={current.id} item={current} />
                        <div className="rating-area">
                          <h3>How well did you remember?</h3>
                          <p>Be honest. The next review is based on your rating.</p>
                          <div className="ratings">
                            {RATING.map((r, i) => (
                              <Button
                                variant="outline"
                                key={r.id}
                                aria-keyshortcuts={String(i + 1)}
                                disabled={busy || mode === "loading" || mode === "error"}
                                onClick={() => rate(r.id)}
                              >
                                <strong>{r.name}</strong>
                                <span>{formatInterval(current.schedule, r.id)}</span>
                                <small>
                                  <Kbd>{i + 1}</Kbd> {r.sub}
                                </small>
                              </Button>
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
                    <Button size="lg" onClick={() => setNav(returnView)}>
                      {sessionScope === "All subjects" ? "Back to today" : "Back to library"}
                    </Button>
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
                  <Button variant="outline" disabled={!ready} onClick={download}>
                    <Download data-icon="inline-start" />
                    Export backup
                  </Button>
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
                                height: (d.count / Math.max(1, ...last7.map((x) => x.count))) * 100 + "%",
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
                          <Progress
                            value={(100 * n) / Math.max(1, cards.length)}
                            aria-label={s + " progress"}
                          />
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
                        <Badge variant="secondary">{h.rating}</Badge>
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
                  <Button variant="outline" onClick={copyPrompt}>
                    <Command data-icon="inline-start" />
                    Copy generation prompt
                  </Button>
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
        <Toaster position="bottom-center" closeButton duration={3000} visibleToasts={2} />
        {searchOpen && (
          <QuickSearch
            items={items}
            subjects={subjects}
            restoreTo={searchOpener}
            close={() => setSearchOpen(false)}
            openSubject={navigateDomain}
            openLesson={(c) => {
              navigateDomain(c.domain);
              openConcept(c);
            }}
            showResults={(q) => {
              navigateDomain("All subjects");
              setQuery(q);
            }}
          />
        )}
        <ConceptEditor
          open={addOpen}
          tab={tab}
          setTab={setTab}
          close={() => setAddOpen(false)}
          busy={busy}
          subjects={subjects}
          canSave={ready}
          save={add}
          copyPrompt={copyPrompt}
          generate={mode === "cloud" && process.env.NODE_ENV === "production" ? generate : undefined}
        />
      </div>
    </TooltipProvider>
  );
}
export default App;
