import { Clock3, Clock9, School, Users, Utensils } from "lucide-react";
import type { AttendanceCounts } from "@/lib/attendance-counts";
import { classColor } from "@/lib/class-colors";
import { cn } from "@/lib/utils";

export type CategoryFilter =
  | "packed_lunch"
  | "absent_to_school"
  | "present_am"
  | "present_pm"
  | null;

type Tone = "neutral" | "maroon" | "stone" | "pm";

const TONE_IDLE: Record<Tone, string> = {
  neutral: "text-stone-800",
  maroon: "text-maroon",
  stone: "text-stone-700",
  pm: "text-present-pm",
};

const TONE_ACTIVE: Record<Tone, string> = {
  neutral: "bg-stone-700 text-white",
  maroon: "bg-maroon text-white",
  stone: "bg-stone-700 text-white",
  pm: "bg-present-pm text-white",
};

interface SummaryRow {
  label: string;
  icon: typeof Users;
  tone: Tone;
  count: (counts: AttendanceCounts) => number;
  /** Rows with a category filter the list when tapped. */
  category?: Exclude<CategoryFilter, null>;
}

const SCHOOL_DAY_ROWS: SummaryRow[] = [
  { label: "Expected", icon: Users, tone: "neutral", count: (c) => c.total },
  {
    label: "Packed lunch",
    icon: Utensils,
    tone: "maroon",
    count: (c) => c.packedLunch,
    category: "packed_lunch",
  },
  {
    label: "No lunch",
    icon: School,
    tone: "stone",
    count: (c) => c.absentToSchool,
    category: "absent_to_school",
  },
];

const HOLIDAY_ROWS: SummaryRow[] = [
  { label: "Present", icon: Users, tone: "neutral", count: (c) => c.present },
  {
    label: "Before 12",
    icon: Clock9,
    tone: "maroon",
    count: (c) => c.am,
    category: "present_am",
  },
  {
    label: "After 12",
    icon: Clock3,
    tone: "pm",
    count: (c) => c.pm,
    category: "present_pm",
  },
];

interface AttendanceSummaryProps {
  totals: AttendanceCounts;
  byClass: { className: string; counts: AttendanceCounts }[];
  isHoliday: boolean;
  categoryFilter: CategoryFilter;
  onCategoryFilterChange: (next: CategoryFilter) => void;
}

/** One small table: a row per count, a column for everyone and one per class. */
export function AttendanceSummary({
  totals,
  byClass,
  isHoliday,
  categoryFilter,
  onCategoryFilterChange,
}: AttendanceSummaryProps) {
  const rows = isHoliday ? HOLIDAY_ROWS : SCHOOL_DAY_ROWS;
  const columns = {
    gridTemplateColumns: `7rem repeat(${byClass.length + 1}, minmax(0, 1fr))`,
  };

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white text-center text-sm">
        <div className="grid text-xs font-semibold leading-7" style={columns} aria-hidden>
          <span className="bg-stone-100 pl-3 text-left text-stone-600">Standard</span>
          <span className="bg-stone-100 text-stone-800">All</span>
          {byClass.map(({ className }) => (
            <span key={className} className={cn("truncate text-white", classColor(className).bg)}>
              {className.replace(/^Standard /, "")}
            </span>
          ))}
        </div>

        {rows.map(({ label, icon: Icon, tone, count, category }) => {
          const active = category !== undefined && categoryFilter === category;
          const rowClass = cn(
            "grid min-h-9 w-full items-center border-t border-stone-200 tabular-nums",
            active ? TONE_ACTIVE[tone] : TONE_IDLE[tone],
          );
          const spoken = [
            `${label}: ${count(totals)}`,
            ...byClass.map(({ className, counts }) => `${className}: ${count(counts)}`),
          ].join(", ");
          const cells = (
            <>
              <span className="flex items-center gap-1.5 whitespace-nowrap pl-3 text-left text-xs font-semibold">
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {label}
              </span>
              <span className="text-base font-bold">{count(totals)}</span>
              {byClass.map(({ className, counts }) => (
                <span
                  key={className}
                  className={cn("font-medium", count(counts) === 0 && !active && "text-stone-400")}
                >
                  {count(counts)}
                </span>
              ))}
            </>
          );

          return category ? (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              aria-label={`${spoken}. ${active ? "Showing list. Tap to clear." : "Tap to show list."}`}
              onClick={() => onCategoryFilterChange(active ? null : category)}
              className={cn(rowClass, "transition-colors", !active && "hover:bg-maroon/[0.03]")}
              style={columns}
            >
              {cells}
            </button>
          ) : (
            <div key={label} role="group" aria-label={spoken} className={rowClass} style={columns}>
              {cells}
            </div>
          );
        })}
      </div>

      {isHoliday && totals.total > 0 ? (
        <div className="flex items-center gap-3">
          <div
            className="flex h-2 flex-1 overflow-hidden rounded-full bg-stone-200"
            role="progressbar"
            aria-valuenow={totals.present}
            aria-valuemin={0}
            aria-valuemax={totals.total}
            aria-label={`${totals.am} before noon, ${totals.pm} after noon, of ${totals.total} expected`}
          >
            <div
              className="h-full bg-maroon transition-[width] duration-300"
              style={{ width: `${(totals.am / totals.total) * 100}%` }}
            />
            <div
              className="h-full bg-present-pm transition-[width] duration-300"
              style={{ width: `${(totals.pm / totals.total) * 100}%` }}
            />
          </div>
          <p className="shrink-0 text-xs tabular-nums text-muted">
            {totals.present} of {totals.total} here
          </p>
        </div>
      ) : null}
    </div>
  );
}
