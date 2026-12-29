"use client";

import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Flag,
  ListFilter,
  Search,
  Upload,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyMedia } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { filters, libraryMatches } from "@/lib/browse";
import { domains, paths, stages, stepById, type Item } from "@/lib/learning";
import { SubjectDrawing } from "./doodles";
import { Hint, Picker, SearchField } from "./study-controls";

export const dateLabel = (n: number) =>
  !n
    ? "New"
    : n <= Date.now()
      ? "Due now"
      : new Date(n).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const checkpoints = new Map(
  paths.flatMap(({ modules }) =>
    modules.flatMap(({ cards, checkpoint, level }) =>
      checkpoint ? [[cards[cards.length - 1].id, { ...checkpoint, stage: stages[level - 1] }] as const] : [],
    ),
  ),
);

export function Checkpoint({ id }: { id: string }) {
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

type IndexProps = { items: Item[]; subjects: string[]; openSubject: (name: string) => void };
export function SubjectIndex({ items, subjects, openSubject }: IndexProps) {
  return (
    <ul className="subject-index">
      {subjects.map((name, i) => {
        const cards = items.filter((c) => c.domain === name);
        const count = cards.filter((c) => c.schedule.reps > 0).length;
        const next = cards.find((c) => !c.schedule.reps);
        const topic = domains.find((d) => d.name === name)?.desc;
        return (
          <li key={name}>
            <button
              aria-label={name}
              aria-describedby={"subject-" + i + " count-" + i}
              onClick={() => openSubject(name)}
            >
              <SubjectDrawing name={name} />
              <span className="subject-copy">
                <strong>{name}</strong>
                <small id={"subject-" + i}>
                  {count
                    ? next
                      ? "Next · " + next.title
                      : "All concepts reviewed"
                    : topic || cards[0]?.module}
                </small>
              </span>
              <span className="subject-count" id={"count-" + i}>
                {count} / {cards.length}
                <span className="sr-only"> reviewed</span>
              </span>
              <ChevronRight size={17} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function Priority({
  card,
  mark,
  disabled,
}: {
  card: Item;
  mark: (c: Item) => void;
  disabled: boolean;
}) {
  const text = card.schedule.marked ? "Remove priority" : "Prioritize";
  return (
    <Hint label={text}>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label={text + " " + card.title}
        aria-pressed={card.schedule.marked}
        disabled={disabled}
        onClick={() => mark(card)}
      >
        <Flag fill={card.schedule.marked ? "currentColor" : "none"} />
      </Button>
    </Hint>
  );
}

type LibraryProps = IndexProps & {
  domain: string;
  query: string;
  filter: string;
  setDomain: (s: string) => void;
  setQuery: (s: string) => void;
  setFilter: (s: string) => void;
  openConcept: (c: Item) => void;
  mark: (c: Item) => void;
  start: () => void;
  openImport: () => void;
  next?: Item;
  now: number;
  disabled: boolean;
  focusId?: string;
};

export function Library({
  items,
  subjects,
  domain,
  query,
  filter,
  setDomain,
  setQuery,
  setFilter,
  openConcept,
  openSubject,
  mark,
  start,
  openImport,
  next,
  now,
  disabled,
  focusId,
}: LibraryProps) {
  const path = paths.find((p) => p.domain === domain);
  const term = query.trim().toLowerCase();
  const browsing = !term && filter === "All concepts";
  const index = browsing && domain === "All subjects";
  const course = browsing ? path : undefined;
  const inScope = domain === "All subjects" ? items : items.filter((c) => c.domain === domain);
  const lessons = inScope.filter((c) => stepById.has(c.id));
  const reviewed = lessons.filter((c) => c.schedule.reps).length;
  const focus =
    lessons.find((c) => c.id === focusId) ??
    lessons.find((c) => c.id === next?.id) ??
    lessons.find((c) => !c.schedule.reps);
  const byId = new Map(lessons.map((c) => [c.id, c]));
  const rows = index
    ? []
    : course
      ? inScope.filter((c) => !stepById.has(c.id))
      : libraryMatches(inScope, term, filter, now, stepById);
  const groups = new Map<string, Item[]>();
  for (const c of rows) {
    const key = JSON.stringify([c.domain, c.module]);
    const group = groups.get(key);
    if (group) group.push(c);
    else groups.set(key, [c]);
  }
  function lessonRow(c: Item) {
    const step = stepById.get(c.id);
    return (
      <div className="concept-row" key={c.id}>
        <button className="concept-main" id={"lesson-" + c.id} onClick={() => openConcept(c)}>
          <span className="concept-copy">
            <strong>{c.title}</strong>
            <small>{c.question}</small>
          </span>
          <span className="row-meta">
            {step ? "Lesson " + step : stages[c.level - 1]}
            <Badge variant={c.schedule.reps && c.schedule.due <= now ? "default" : "secondary"}>
              {dateLabel(c.schedule.due)}
            </Badge>
          </span>
        </button>
        <Priority card={c} disabled={disabled} mark={mark} />
      </div>
    );
  }
  return (
    <>
      <div className="page-heading">
        <h1>{domain === "All subjects" ? "Library" : domain}</h1>
        <Button variant="outline" onClick={openImport}>
          <Upload data-icon="inline-start" />
          Import concepts
        </Button>
      </div>
      <div className="library-toolbar">
        <SearchField query={query} onChange={setQuery} />
        <Picker
          label="Subject"
          icon={BookOpen}
          value={domain}
          options={["All subjects", ...subjects]}
          onChange={setDomain}
        />
        <Picker
          label="Filter by review status"
          icon={ListFilter}
          value={filter}
          options={filters}
          onChange={setFilter}
        />
      </div>
      {course && (
        <section className="course" aria-label="Learning path">
          <div className="course-summary">
            <SubjectDrawing name={domain} />
            <div className="course-next">
              <p>
                {reviewed} of {lessons.length} lessons reviewed
              </p>
              <h2>
                {next?.title ??
                  (reviewed < lessons.length ? "Today’s new cards are done." : "You’re up to date.")}
              </h2>
              <Progress value={(100 * reviewed) / lessons.length} aria-label={domain + " progress"} />
            </div>
            {next && (
              <Button size="lg" disabled={disabled} onClick={start}>
                {next.schedule.reps ? "Review due" : reviewed ? "Continue learning" : "Start learning"}
                <ArrowRight data-icon="inline-end" />
              </Button>
            )}
          </div>
          <div className="section-title">
            <h2>Course outline</h2>
            <span>{course.modules.length} modules</span>
          </div>
          <Tabs key={domain} defaultValue={String(focus?.level ?? 1)}>
            <TabsList aria-label="Course stage">
              {stages.map((stage, i) => (
                <TabsTrigger key={stage} value={String(i + 1)}>
                  {stage}
                </TabsTrigger>
              ))}
            </TabsList>
            {stages.map((stage, i) => {
              const units = course.modules.filter((m) => m.level === i + 1);
              const chosen =
                units.find((m) => m.name === focus?.module) ||
                units.find((m) => m.cards.some((c) => !byId.get(c.id)?.schedule.reps)) ||
                units[0];
              const last = units[units.length - 1];
              return (
                <TabsContent key={stage} value={String(i + 1)}>
                  <Accordion type="multiple" defaultValue={[chosen.name]}>
                    {units.map((unit) => {
                      const number = course.modules.indexOf(unit) + 1;
                      const cards = unit.cards.map((c) => byId.get(c.id)).filter((c): c is Item => !!c);
                      const done = cards.filter((c) => c.schedule.reps).length;
                      return (
                        <AccordionItem key={unit.name} value={unit.name}>
                          <AccordionTrigger>
                            <span className="unit-number">{String(number).padStart(2, "0")}</span>
                            <span className="unit-heading">{unit.name}</span>
                            <span className="unit-count">
                              {done === cards.length && <Check size={15} />}
                              {done} / {cards.length}
                              <span className="sr-only"> reviewed</span>
                            </span>
                          </AccordionTrigger>
                          <AccordionContent>
                            <p className="unit-goal">{unit.goal}</p>
                            {cards.map(lessonRow)}
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                  {last.checkpoint && <Checkpoint id={last.cards[last.cards.length - 1].id} />}
                </TabsContent>
              );
            })}
          </Tabs>
          <a className="text-button" href={course.reading.url} target="_blank" rel="noreferrer">
            {course.reading.title} <ArrowUpRight size={15} />
          </a>
        </section>
      )}
      {!course && (
        <div className="library-summary">
          <span role="status">
            {index ? subjects.length + " subjects · " : ""}
            {index ? items.length : rows.length} {rows.length === 1 ? "concept" : "concepts"}
          </span>
          {term || filter !== "All concepts" ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                setFilter("All concepts");
              }}
            >
              Clear filters
            </Button>
          ) : (
            <Button variant="ghost" disabled={!next || disabled} onClick={start}>
              {index ? "Study all subjects" : "Study subject"}
              <ChevronRight data-icon="inline-end" />
            </Button>
          )}
        </div>
      )}
      {index && <SubjectIndex items={items} subjects={subjects} openSubject={openSubject} />}
      {!index && !course && !rows.length && (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Search />
            </EmptyMedia>
            <EmptyTitle>{!term && filter === "Due" ? "No reviews due" : "No matching concepts"}</EmptyTitle>
            <EmptyDescription>Try another search or change the subject or review status.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {course && rows.length > 0 && <h2>Personal concepts</h2>}
      {Array.from(groups, ([key, cards]) => (
        <section key={key} className="module">
          <div className="module-heading">
            <SubjectDrawing name={cards[0].domain} />
            <div>
              <h2>{cards[0].module}</h2>
              <span>
                {cards[0].domain} · {cards.length} {cards.length === 1 ? "concept" : "concepts"}
              </span>
            </div>
          </div>
          {cards.map(lessonRow)}
        </section>
      ))}
    </>
  );
}
