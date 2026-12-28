"use client";

import { type Ref, useRef } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { classColor } from "@/lib/class-colors";
import { cn } from "@/lib/utils";

export const ALL_CLASSES = "all";

interface StudentFinderProps {
  search: string;
  onSearchChange: (value: string) => void;
  classFilter: string;
  onClassFilterChange: (value: string) => void;
  /** Leave empty to show the search box alone. */
  classes: string[];
  ref?: Ref<HTMLDivElement>;
}

/** Name search and one-tap class buttons. Stays under the navbar while scrolling. */
export function StudentFinder({
  search,
  onSearchChange,
  classFilter,
  onClassFilterChange,
  classes,
  ref,
}: StudentFinderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      ref={ref}
      className="sticky top-14 z-30 -mx-4 space-y-2 border-b border-border bg-surface px-4 py-3 sm:-mx-6 sm:px-6"
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        <Input
          ref={inputRef}
          placeholder="Search by name…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          // Select the last name searched, so typing the next one replaces it.
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          // 16px text stops iPhones zooming in when the box is tapped.
          className="h-12 border-stone-400 pl-10 pr-12 text-base"
          aria-label="Search students by name"
        />
        {search ? (
          <button
            type="button"
            aria-label="Clear search"
            className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center text-stone-600"
            onClick={() => {
              onSearchChange("");
              inputRef.current?.focus();
            }}
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      {classes.length > 0 ? (
        <div className="flex gap-1" role="group" aria-label="Filter by class">
          {[ALL_CLASSES, ...classes].map((name) => {
            const selected = classFilter === name;
            const color =
              name === ALL_CLASSES ? { bg: "bg-maroon", text: "text-maroon" } : classColor(name);
            return (
              <button
                key={name}
                type="button"
                aria-pressed={selected}
                aria-label={name === ALL_CLASSES ? "All classes" : name}
                onClick={() => onClassFilterChange(name)}
                className={cn(
                  "h-11 min-w-0 flex-1 whitespace-nowrap rounded-lg border text-[13px] font-semibold transition-colors",
                  selected
                    ? cn("border-transparent text-white", color.bg)
                    : cn("border-border bg-white", color.text),
                )}
              >
                {name === ALL_CLASSES ? "All" : name.replace(/^Standard /, "Std ")}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
