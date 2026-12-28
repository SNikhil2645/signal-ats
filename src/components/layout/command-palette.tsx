"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Briefcase,
  CornerDownLeft,
  FileDown,
  LayoutGrid,
  ScanLine,
  Search,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { useSignalATS } from "@/context/signal-ats-context";
import { cn } from "@/lib/utils";

interface CommandItem {
  id: string;
  group: "Navigation" | "Target Roles & Demos" | "Actions";
  label: string;
  hint?: string;
  icon: typeof LayoutGrid;
  onSelect: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    scenarios,
    selectScenario,
    resetWeights,
  } = useSignalATS();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const items = useMemo<CommandItem[]>(() => {
    const close = () => {
      setCommandPaletteOpen(false);
      setQuery("");
      setSelectedIndex(0);
    };

    const nav: CommandItem[] = [
      {
        id: "nav-overview",
        group: "Navigation",
        label: "Overview — Spatial Bento",
        hint: "/",
        icon: LayoutGrid,
        onSelect: () => {
          router.push("/");
          close();
        },
      },
      {
        id: "nav-analyzer",
        group: "Navigation",
        label: "Analyzer Workspace",
        hint: "/analyze",
        icon: ScanLine,
        onSelect: () => {
          router.push("/analyze");
          close();
        },
      },
      {
        id: "nav-tailor",
        group: "Navigation",
        label: "Tailor & Export Studio",
        hint: "/tailor",
        icon: Wand2,
        onSelect: () => {
          router.push("/tailor");
          close();
        },
      },
    ];

    const roles: CommandItem[] = scenarios.map((s) => ({
      id: `role-${s.id}`,
      group: "Target Roles & Demos",
      label: `Load ${s.label} (${s.company})`,
      hint: `${s.score}/100`,
      icon: Briefcase,
      onSelect: () => {
        selectScenario(s.id);
        router.push("/");
        close();
      },
    }));

    const actions: CommandItem[] = [
      {
        id: "act-reset-weights",
        group: "Actions",
        label: "Reset Rubric Weights to Defaults",
        hint: "45 / 25 / 20 / 10",
        icon: Sparkles,
        onSelect: () => {
          resetWeights();
          close();
        },
      },
      {
        id: "act-export",
        group: "Actions",
        label: "Open ATS PDF Export Studio",
        hint: "PDF",
        icon: FileDown,
        onSelect: () => {
          router.push("/tailor");
          close();
        },
      },
    ];

    return [...nav, ...roles, ...actions];
  }, [resetWeights, router, scenarios, selectScenario, setCommandPaletteOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.hint ?? "").toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (!commandPaletteOpen) return;
    const t = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(t);
  }, [commandPaletteOpen]);

  useEffect(() => {
    if (!commandPaletteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCommandPaletteOpen(false);
        setQuery("");
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex(
          (prev) => (prev - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length)
        );
      } else if (e.key === "Enter" && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].onSelect();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandPaletteOpen, filtered, selectedIndex, setCommandPaletteOpen]);

  if (!commandPaletteOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[14vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search and navigation"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="glass-panel w-full max-w-lg overflow-hidden rounded-2xl border border-hairline-strong"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
          <Search className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Jump to view, switch target role, or run action…"
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            aria-label="Close command palette"
            className="rounded-md p-1 text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="thin-scroll max-h-80 overflow-y-auto p-2" role="listbox">
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-ink-muted">
              No matching commands found.
            </li>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <li key={item.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={item.onSelect}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-xs transition-colors cursor-pointer",
                      active
                        ? "bg-brand-soft text-ink ring-1 ring-brand-border"
                        : "text-ink-secondary hover:bg-subtle hover:text-ink"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={cn("h-4 w-4", active ? "text-brand" : "text-ink-muted")}
                        aria-hidden="true"
                      />
                      <span className="flex flex-col">
                        <span className="font-medium text-ink">{item.label}</span>
                        <span className="text-[10px] text-ink-muted">{item.group}</span>
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5 font-mono text-[10px] text-ink-muted">
                      {item.hint}
                      {active && <CornerDownLeft className="h-3 w-3 text-brand" aria-hidden="true" />}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-hairline px-4 py-2 font-mono text-[10px] text-ink-muted">
          <span>↑↓ navigate · Enter select</span>
          <span>Esc close</span>
        </div>
      </div>
    </div>
  );
}
