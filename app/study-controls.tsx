"use client";

import { useState, type ReactElement, type ReactNode } from "react";
import { ArrowRight, CornerDownLeft, Monitor, Moon, Search, Sun, X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { quickMatches } from "@/lib/browse";
import { stepById, type Item } from "@/lib/learning";
import { SubjectDrawing } from "./doodles";

export function Hint({ children, label }: { children: ReactElement; label: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent sideOffset={6}>{label}</TooltipContent>
    </Tooltip>
  );
}

const appearances = [
  { name: "System", id: "system", Icon: Monitor },
  { name: "Light", id: "light", Icon: Sun },
  { name: "Dark", id: "dark", Icon: Moon },
];

export function AppearanceMenu() {
  const [choice, setChoice] = useState("system");
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) setChoice(document.documentElement.dataset.appearance || "system");
      }}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-lg" aria-label="Appearance" data-appearance-picker="">
              <Sun className="sun-icon" />
              <Moon className="moon-icon" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent sideOffset={6}>Appearance</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" sideOffset={8} className="min-w-40">
        <DropdownMenuLabel>Appearance</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={choice}
          onValueChange={(value) => {
            setChoice(value);
            document.dispatchEvent(new CustomEvent("anki:appearance", { detail: value }));
          }}
        >
          {appearances.map(({ name, id, Icon }) => (
            <DropdownMenuRadioItem key={id} value={id}>
              <Icon />
              {name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Picker({
  label,
  id,
  icon: Icon,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  id?: string;
  icon?: LucideIcon;
  value: string;
  options: string[];
  onChange: (s: string) => void;
  disabled?: boolean;
}) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} aria-label={label}>
        {Icon && <Icon />}
        <SelectValue>{value}</SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" align="start" sideOffset={4}>
        <SelectGroup>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function SearchField({ query, onChange }: { query: string; onChange: (s: string) => void }) {
  return (
    <InputGroup>
      <InputGroupInput
        id="library-search"
        aria-label="Search library"
        placeholder="Search concepts or topics…"
        value={query}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onChange("");
        }}
      />
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      {!!query && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            aria-label="Clear search"
            size="icon-sm"
            onClick={() => {
              onChange("");
              document.getElementById("library-search")?.focus();
            }}
          >
            <X />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}

export function QuickSearch({
  items,
  subjects,
  close,
  openSubject,
  openLesson,
  showResults,
  restoreTo,
}: {
  items: Item[];
  subjects: string[];
  close: () => void;
  openSubject: (s: string) => void;
  openLesson: (item: Item) => void;
  showResults: (query: string) => void;
  restoreTo: HTMLElement | null;
}) {
  const [query, setQuery] = useState("");
  const text = query.trim().toLowerCase();
  const courses = subjects.filter((name) => name.toLowerCase().includes(text));
  const matches = quickMatches(items, text);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        className="quick-search"
        showCloseButton={false}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          restoreTo?.focus({ preventScroll: true });
        }}
      >
        <DialogTitle className="sr-only">Search concepts</DialogTitle>
        <DialogDescription className="sr-only">
          Search all subjects. Use the arrow keys and Enter to open a result.
        </DialogDescription>
        <Command shouldFilter={false} label="Find a lesson or subject">
          <div className="quick-top">
            <CommandInput value={query} onValueChange={setQuery} placeholder="Find a lesson or subject…" />
            <Button variant="ghost" size="icon-lg" aria-label="Close search" onClick={close}>
              <X />
            </Button>
          </div>
          <CommandList>
            <CommandEmpty>No matches. Try a different word or subject.</CommandEmpty>
            {courses.length > 0 && (
              <CommandGroup heading="Subjects">
                {courses.map((s) => (
                  <CommandItem key={s} value={"subject " + s} onSelect={() => openSubject(s)}>
                    <SubjectDrawing name={s} />
                    <span>{s}</span>
                    <ArrowRight />
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {matches.length > 0 && (
              <CommandGroup heading="Lessons">
                {matches.slice(0, 9).map((c) => (
                  <CommandItem key={c.id} value={"lesson " + c.id} onSelect={() => openLesson(c)}>
                    <SubjectDrawing name={c.domain} />
                    <span>
                      {c.title}
                      <small>
                        {c.domain} · {c.module}
                        {stepById.has(c.id) && " · Lesson " + stepById.get(c.id)}
                      </small>
                    </span>
                    <CornerDownLeft />
                  </CommandItem>
                ))}
                <CommandItem value="all-results" onSelect={() => showResults(query.trim())}>
                  <Search />
                  <span>
                    View all {matches.length} {matches.length === 1 ? "result" : "results"} in Library
                  </span>
                  <ArrowRight />
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
          <div className="quick-help">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> Navigate <Kbd>Enter</Kbd> Open <Kbd>Esc</Kbd> Close
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
