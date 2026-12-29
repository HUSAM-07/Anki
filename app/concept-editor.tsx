"use client";

import { useRef, useState } from "react";
import { Copy, PenLine, Plus, Sparkles, Upload, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { stages, type Concept } from "@/lib/learning";
import { Picker } from "./study-controls";

const initial = {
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
};

const fields = [
  ["question", "Recall question", "What should I be able to explain?"],
  ["answer", "Core answer", "A precise, short answer"],
  ["explanation", "First-principles explanation", "Why and how does it work?"],
  ["example", "Real-world example", "Connect it to something concrete"],
  ["exercise", "Practice exercise", "A problem, derivation or coding challenge"],
  ["solution", "Worked solution", "Explain the reasoning step by step"],
] as const;
type Props = {
  open: boolean;
  tab: string;
  setTab: (tab: string) => void;
  close: () => void;
  subjects: string[];
  busy: boolean;
  canSave: boolean;
  save: (draft: unknown) => Promise<void>;
  generate?: (topic: string) => Promise<Concept>;
  copyPrompt: () => void;
};
export function ConceptEditor({
  open,
  tab,
  setTab,
  close,
  subjects,
  busy,
  canSave,
  save,
  generate,
  copyPrompt,
}: Props) {
  const [form, setForm] = useState(initial);
  const [raw, setRaw] = useState("");
  const [topic, setTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [draftError, setDraftError] = useState("");
  const [error, setError] = useState("");
  const [draftReady, setDraftReady] = useState(false);
  const [invalid, setInvalid] = useState("");
  const opener = useRef<HTMLElement | null>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const importMode = tab === "import";
  const hasContent = !!form.title.trim() || fields.some(([key]) => !!form[key].trim());

  async function draft() {
    if (!generate || !topic.trim() || busy) return;
    setDraftError("");
    setError("");
    setInvalid("");
    setGenerating(true);
    try {
      const next = await generate(topic.trim());
      setForm(next);
      setDraftReady(true);
    } catch (e) {
      setDraftError(e instanceof Error ? e.message : "Could not generate this draft.");
    } finally {
      setGenerating(false);
    }
  }
  async function submit() {
    if (busy || !canSave) return;
    setInvalid("");
    setError("");
    let value: unknown = form;
    if (importMode) {
      try {
        value = JSON.parse(raw);
      } catch {
        setInvalid("json");
        setError("Paste valid JSON, including the opening and closing brackets.");
        document.getElementById("concept-json")?.focus();
        return;
      }
    } else {
      const missing = ["title", "domain", "module", ...fields.map(([key]) => key)].find(
        (key) => !String(form[key as keyof typeof form]).trim(),
      );
      if (missing) {
        setInvalid(missing);
        document.getElementById("concept-" + missing)?.focus();
        return;
      }
    }
    try {
      await save(value);
      if (importMode) setRaw("");
      else {
        setForm({ ...initial, domain: form.domain, module: form.module, level: form.level });
        setTopic("");
        setDraftReady(false);
        setDraftError("");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save this concept.");
    }
  }
  function editorField(
    key: Exclude<keyof typeof initial, "level">,
    label: string,
    placeholder: string,
    multiline = false,
  ) {
    const id = "concept-" + key;
    const props = {
      id,
      value: form[key],
      required: true,
      disabled: busy,
      maxLength: 8000,
      placeholder,
      "aria-invalid": invalid === key,
      "aria-describedby": invalid === key ? id + "-error" : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setForm({ ...form, [key]: e.target.value });
        if (invalid === key) setInvalid("");
        setError("");
      },
    };
    return (
      <Field key={key} data-invalid={invalid === key} data-disabled={busy}>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {multiline ? (
          <Textarea {...props} rows={2} />
        ) : (
          <Input {...props} list={key === "domain" ? "subjects" : undefined} />
        )}
        {invalid === key && (
          <FieldError id={id + "-error"}>Enter a value for {label.toLowerCase()}.</FieldError>
        )}
      </Field>
    );
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value && !busy) close();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="concept-editor"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          opener.current = document.activeElement as HTMLElement;
          setError("");
          setInvalid("");
          setDraftError("");
          document
            .getElementById(importMode ? "concept-json" : generate ? "topic" : "concept-title")
            ?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          opener.current?.focus({ preventScroll: true });
        }}
      >
        <DialogHeader>
          <DialogTitle>New concept</DialogTitle>
          <DialogDescription>Write a card, draft one with AI, or import a batch.</DialogDescription>
        </DialogHeader>
        <Button
          variant="ghost"
          size="icon-lg"
          disabled={busy}
          aria-label="Close dialog"
          className="editor-close"
          onClick={close}
        >
          <X />
        </Button>
        <Tabs
          value={tab}
          onValueChange={(value) => {
            setTab(value);
            setError("");
            setInvalid("");
            scrollArea.current?.scrollTo(0, 0);
          }}
        >
          <TabsList aria-label="Add concepts">
            <TabsTrigger value="create" disabled={busy}>
              <PenLine />
              Create concept
            </TabsTrigger>
            <TabsTrigger value="import" disabled={busy}>
              <Upload />
              Import JSON
            </TabsTrigger>
          </TabsList>
          <div className="editor-scroll" ref={scrollArea}>
            <TabsContent value="create">
              {generate && (
                <form
                  className="ai-draft"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!busy && topic.trim()) {
                      if (hasContent) setConfirm(true);
                      else void draft();
                    }
                  }}
                >
                  <Field data-invalid={!!draftError} data-disabled={busy}>
                    <FieldLabel htmlFor="topic">
                      <Sparkles /> Draft with AI
                    </FieldLabel>
                    <InputGroup>
                      <InputGroupInput
                        id="topic"
                        value={topic}
                        maxLength={200}
                        placeholder="Why do gears multiply torque?"
                        aria-describedby={draftError ? "draft-error" : "draft-note"}
                        aria-invalid={!!draftError}
                        disabled={busy}
                        onChange={(e) => {
                          setTopic(e.target.value);
                          setDraftError("");
                          setDraftReady(false);
                        }}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          size="sm"
                          variant="secondary"
                          type="submit"
                          disabled={busy || !topic.trim()}
                        >
                          {generating && <Spinner data-icon="inline-start" />}
                          {generating ? "Drafting…" : "Generate"}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    <FieldDescription id="draft-note" role="status">
                      {draftReady
                        ? "Draft ready. Check the answer and solution before saving."
                        : "Only the topic is sent to Cloudflare Workers AI."}
                    </FieldDescription>
                    {draftError && <FieldError id="draft-error">{draftError}</FieldError>}
                  </Field>
                </form>
              )}
              <FieldGroup>
                {editorField("title", "Concept title", "e.g. How gears multiply torque")}
                <div className="form-grid">
                  {editorField("domain", "Subject", "Choose or type a subject")}
                  <datalist id="subjects">
                    {subjects.map((s) => (
                      <option value={s} key={s} />
                    ))}
                  </datalist>
                  {editorField("module", "Module", "Foundations")}
                </div>
                <Field data-disabled={busy}>
                  <FieldLabel htmlFor="difficulty">Difficulty</FieldLabel>
                  <Picker
                    label="Difficulty"
                    id="difficulty"
                    value={stages[form.level - 1]}
                    options={stages}
                    disabled={busy}
                    onChange={(stage) => setForm({ ...form, level: stages.indexOf(stage) + 1 })}
                  />
                </Field>
                {fields.map(([key, label, placeholder]) => editorField(key, label, placeholder, true))}
              </FieldGroup>
            </TabsContent>
            <TabsContent value="import">
              <FieldGroup>
                <Field data-invalid={invalid === "json"} data-disabled={busy}>
                  <FieldLabel htmlFor="concept-json">Concepts as JSON</FieldLabel>
                  <FieldDescription id="json-help">
                    Paste one concept or up to 40 in an array. Use the prompt to get a compatible format from
                    ChatGPT.
                  </FieldDescription>
                  <Textarea
                    id="concept-json"
                    rows={8}
                    value={raw}
                    onChange={(e) => {
                      setRaw(e.target.value);
                      setInvalid("");
                      setError("");
                    }}
                    disabled={busy}
                    required
                    aria-invalid={invalid === "json"}
                    aria-describedby={error ? "json-help editor-error" : "json-help"}
                    placeholder={
                      '[{"title":"…","domain":"Mathematics","module":"Foundations","question":"…","answer":"…","explanation":"…","example":"…","exercise":"…","solution":"…"}]'
                    }
                  />
                </Field>
                <Button variant="outline" onClick={copyPrompt}>
                  <Copy data-icon="inline-start" />
                  Copy generation prompt
                </Button>
              </FieldGroup>
            </TabsContent>
          </div>
        </Tabs>
        <footer className="editor-actions">
          {(error || !canSave) && (
            <Alert variant="destructive" id="editor-error" role="alert">
              <AlertDescription>
                {error || "Waiting for your library to sync before saving."}
              </AlertDescription>
            </Alert>
          )}
          <Button variant="ghost" disabled={busy} onClick={close}>
            Cancel
          </Button>
          <Button disabled={busy || !canSave} onClick={submit}>
            {busy ? (
              <Spinner data-icon="inline-start" />
            ) : importMode ? (
              <Upload data-icon="inline-start" />
            ) : (
              <Plus data-icon="inline-start" />
            )}
            {generating ? "Drafting…" : busy ? "Saving…" : importMode ? "Import concepts" : "Add concept"}
          </Button>
        </footer>
        <AlertDialog open={confirm} onOpenChange={setConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Replace this draft?</AlertDialogTitle>
              <AlertDialogDescription>
                The new AI draft will replace your unsaved card if generation succeeds.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep editing</AlertDialogCancel>
              <AlertDialogAction onClick={draft}>Replace draft</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
