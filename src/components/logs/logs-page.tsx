"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Clock3, Clock9, School, UserRound, Utensils } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { LoadError } from "@/components/ui/load-error";
import { ALL_CLASSES, StudentFinder } from "@/components/ui/student-finder";
import { useListTop } from "@/hooks/use-list-top";
import { useToday } from "@/hooks/use-today";
import { api, errorReason } from "@/lib/api";
import { statusLogLabel } from "@/lib/attendance-status";
import { matchesName } from "@/lib/search";
import type { AttendanceLog, AttendanceLogEvent } from "@/lib/types";
import {
  addDaysIso,
  cn,
  formatDate,
  formatDayMonth,
  formatTime,
  isoDay,
  WEEKDAY_LABELS,
} from "@/lib/utils";

/** Children listed per day before "Show all". */
const CHILDREN_SHOWN = 8;

function LogIcon({ log }: { log: AttendanceLog }) {
  const eventType: AttendanceLogEvent = log.event_type ?? "status";
  if (eventType === "needs_packed_lunch") {
    return (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-maroon/10 text-maroon">
        <Utensils className="h-3.5 w-3.5" />
      </div>
    );
  }
  if (eventType === "packed_lunch_recurrence") {
    return (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-maroon/10 text-maroon">
        <Utensils className="h-3.5 w-3.5" />
      </div>
    );
  }
  if (eventType === "absent_to_school") {
    return (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-stone-200 text-stone-600">
        <School className="h-3.5 w-3.5" />
      </div>
    );
  }
  const status = log.status;
  if (status === "present_am") {
    return (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-maroon/10 text-maroon">
        <Clock9 className="h-3.5 w-3.5" />
      </div>
    );
  }
  if (status === "present_pm") {
    return (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-present-pm/15 text-present-pm">
        <Clock3 className="h-3.5 w-3.5" />
      </div>
    );
  }
  return (
    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-50 text-stone-400">
      <UserRound className="h-3.5 w-3.5" />
    </div>
  );
}

/** What was done, without the child's name (the row already shows it). */
function actionText(log: AttendanceLog): string {
  const weekly = Number(log.flag_value);
  // Lunch can be set ahead, so say which day it is for when that isn't the day it was marked.
  const other =
    log.date === markedDay(log) ? "" : ` for ${formatDayMonth(log.date)}`;
  switch (log.event_type ?? "status") {
    case "packed_lunch_recurrence":
      // The backend stores the weekday as 0 to 6 when it starts and -1 to -7 when it stops.
      return weekly < 0
        ? `stopped packed lunch every ${WEEKDAY_LABELS[-weekly - 1]}`
        : `set packed lunch every ${WEEKDAY_LABELS[weekly]}`;
    case "needs_packed_lunch":
      return (log.flag_value ? "set packed lunch" : "cleared packed lunch") + other;
    case "absent_to_school":
      return (log.flag_value ? "marked no lunch" : "cleared no lunch") + other;
    default:
      return (log.status ? `marked as ${statusLogLabel(log.status)}` : "cleared the mark") + other;
  }
}

/** The day someone tapped, not the day the lunch or attendance is for. */
function markedDay(log: AttendanceLog): string {
  return isoDay(new Date(log.created_at));
}

/**
 * "No lunch" used to write an "absent" entry straight after its own. Leave that one
 * out, so one tap is one entry.
 */
function withoutRepeats(logs: AttendanceLog[]): AttendanceLog[] {
  const sameTap = (a: AttendanceLog, b: AttendanceLog) =>
    a.student_id === b.student_id &&
    a.teacher_id === b.teacher_id &&
    a.date === b.date &&
    Math.abs(Date.parse(a.created_at) - Date.parse(b.created_at)) < 2000;
  const noLunch = logs.filter((l) => l.event_type === "absent_to_school" && l.flag_value);
  return logs.filter(
    (log) =>
      (log.event_type ?? "status") !== "status" ||
      log.status !== "absent" ||
      !noLunch.some((other) => sameTap(log, other)),
  );
}

function ChildLogs({ entries }: { entries: AttendanceLog[] }) {
  const [open, setOpen] = useState(false);
  const [latest] = entries;
  const hasMore = entries.length > 1;

  const row = (
    <>
      <LogIcon log={latest} />
      <span className="min-w-0 flex-1">
        <span className="block break-words text-base font-semibold leading-snug text-stone-900">
          {latest.student_name}
        </span>
        <span className="block text-sm leading-snug text-muted">
          {latest.teacher_name} {actionText(latest)}, {formatTime(latest.created_at)}
        </span>
      </span>
      {hasMore ? (
        <span className="flex shrink-0 items-center gap-1 text-sm text-muted">
          {entries.length} entries
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
            aria-hidden
          />
        </span>
      ) : null}
    </>
  );

  const rowClass = "flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left";

  return (
    <li>
      {hasMore ? (
        <button
          type="button"
          className={rowClass}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {row}
        </button>
      ) : (
        <div className={rowClass}>{row}</div>
      )}
      {open ? (
        <ul className="space-y-1.5 bg-stone-50 py-2.5 pl-14 pr-4">
          {entries.map((log) => (
            <li key={log.id} className="flex gap-2 text-sm leading-snug text-stone-800">
              <time
                dateTime={log.created_at}
                className="w-16 shrink-0 tabular-nums text-muted"
              >
                {formatTime(log.created_at)}
              </time>
              <span className="min-w-0 flex-1">
                <span className="font-semibold text-maroon">{log.teacher_name}</span>{" "}
                {actionText(log)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function DayLogs({
  day,
  entries,
  defaultOpen,
}: {
  day: string;
  entries: AttendanceLog[];
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [showAll, setShowAll] = useState(false);

  const children = useMemo(() => {
    const map = new Map<string, AttendanceLog[]>();
    for (const log of entries) {
      const list = map.get(log.student_id) ?? [];
      list.push(log);
      map.set(log.student_id, list);
    }
    return [...map.entries()];
  }, [entries]);

  const visible = showAll ? children : children.slice(0, CHILDREN_SHOWN);

  return (
    <Card className="overflow-hidden border-red-100">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span>
          <span className="block text-base font-semibold text-maroon">{formatDate(day)}</span>
          <span className="block text-sm text-muted">
            {children.length} {children.length === 1 ? "child" : "children"} · {entries.length}{" "}
            {entries.length === 1 ? "entry" : "entries"}
          </span>
        </span>
        <ChevronDown
          className={cn("h-5 w-5 shrink-0 text-muted transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>

      {open ? (
        <>
          <ul className="divide-y divide-stone-100 border-t border-red-50">
            {visible.map(([studentId, childEntries]) => (
              <ChildLogs key={studentId} entries={childEntries} />
            ))}
          </ul>
          {children.length > CHILDREN_SHOWN ? (
            <button
              type="button"
              className="min-h-11 w-full border-t border-red-50 px-4 text-sm font-semibold text-dark-red"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? "Show fewer" : `Show all ${children.length} children`}
            </button>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

type Period = "recent" | "today" | "yesterday" | "pick";

const PERIODS: { value: Period; label: string }[] = [
  { value: "recent", label: "Recent" },
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "pick", label: "Pick a day" },
];

/** The backend sends this many entries when no dates are chosen. */
const RECENT_LIMIT = 200;

function chipClass(selected: boolean): string {
  return cn(
    "h-11 rounded-lg border text-sm font-semibold transition-colors",
    selected ? "border-maroon bg-maroon text-white" : "border-border bg-white text-stone-700",
  );
}

/** From the start of the first day to the end of the last, on this phone's clock. */
function logsPath(from: string, until: string): string {
  if (!from) return "/api/v1/attendance/logs";
  const params = new URLSearchParams({
    marked_from: new Date(`${from}T00:00:00`).toISOString(),
    marked_before: new Date(`${addDaysIso(until, 1)}T00:00:00`).toISOString(),
  });
  return `/api/v1/attendance/logs?${params}`;
}

export function LogsPage() {
  const today = useToday();
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [period, setPeriod] = useState<Period>("recent");
  const [pickedDay, setPickedDay] = useState("");
  const [pickedUntil, setPickedUntil] = useState("");
  const [search, setSearch] = useState("");
  const [teacherId, setTeacherId] = useState<string | null>(null);
  const { finderRef, listRef } = useListTop(search, teacherId ?? "");

  const from =
    period === "today"
      ? today
      : period === "yesterday"
        ? addDaysIso(today, -1)
        : period === "pick"
          ? pickedDay
          : "";
  const until = period === "pick" && pickedUntil > from ? pickedUntil : from;
  const path = logsPath(from, until);

  const latestLoad = useRef(0);
  const load = useCallback(async () => {
    const thisLoad = ++latestLoad.current;
    setLoading(true);
    setLoadError("");
    try {
      const data = await api<AttendanceLog[]>(path);
      if (thisLoad === latestLoad.current) setLogs(data);
    } catch (e) {
      if (thisLoad === latestLoad.current) setLoadError(errorReason(e));
    } finally {
      if (thisLoad === latestLoad.current) setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  const entries = useMemo(() => withoutRepeats(logs), [logs]);

  const teachers = useMemo(() => {
    const names = new Map(entries.map((log) => [log.teacher_id, log.teacher_name]));
    return [...names].sort(([, a], [, b]) => a.localeCompare(b));
  }, [entries]);

  // Someone picked on one day may have no entries on the next.
  const teacher = teachers.some(([id]) => id === teacherId) ? teacherId : null;
  const filtering = search.trim().length > 0 || teacher !== null;

  const byDay = useMemo(() => {
    const map = new Map<string, AttendanceLog[]>();
    for (const log of entries) {
      if (teacher !== null && log.teacher_id !== teacher) continue;
      if (!matchesName(log.student_name, search)) continue;
      const day = markedDay(log);
      map.set(day, [...(map.get(day) ?? []), log]);
    }
    return [...map];
  }, [entries, teacher, search]);

  const waitingForDay = period === "pick" && !pickedDay;

  return (
    <div className="space-y-4">
      <PageHeader title="Attendance logs" description="Who marked whom, and when." />

      <StudentFinder
        ref={finderRef}
        search={search}
        onSearchChange={setSearch}
        classFilter={ALL_CLASSES}
        onClassFilterChange={() => {}}
        classes={[]}
      />

      <div className="grid grid-cols-4 gap-1" role="group" aria-label="Which days to show">
        {PERIODS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={period === value}
            className={cn(chipClass(period === value), "whitespace-nowrap text-[13px] sm:text-sm")}
            onClick={() => setPeriod(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {period === "pick" ? (
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="log-day">Day</Label>
            <Input
              id="log-day"
              type="date"
              value={pickedDay}
              max={today}
              onChange={(e) => setPickedDay(e.target.value)}
              className="h-11"
            />
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="log-until">Until (optional)</Label>
            <Input
              id="log-until"
              type="date"
              value={pickedUntil}
              min={pickedDay}
              max={today}
              disabled={!pickedDay}
              onChange={(e) => setPickedUntil(e.target.value)}
              className="h-11"
            />
          </div>
        </div>
      ) : null}

      {!loading && !loadError && !waitingForDay && teachers.length > 1 ? (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by teacher">
          <button
            type="button"
            aria-pressed={teacher === null}
            className={cn(chipClass(teacher === null), "px-3")}
            onClick={() => setTeacherId(null)}
          >
            All teachers
          </button>
          {teachers.map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={teacher === id}
              className={cn(chipClass(teacher === id), "px-3")}
              onClick={() => setTeacherId(id)}
            >
              {name}
            </button>
          ))}
        </div>
      ) : null}

      <div ref={listRef} className="space-y-3">
        {waitingForDay ? (
          <EmptyState title="Pick a day above" description="Add a second day to see a range." />
        ) : loading ? (
          <ListSkeleton count={2} itemClassName="h-28" />
        ) : loadError ? (
          <LoadError what="the logs" reason={loadError} onRetry={load} />
        ) : (
          <>
            {period === "recent" && logs.length >= RECENT_LIMIT ? (
              <p className="text-sm text-muted">
                Showing the latest {RECENT_LIMIT} entries. Pick a day to see older ones.
              </p>
            ) : null}
            {byDay.length === 0 ? (
              filtering ? (
                <EmptyState
                  title="No matches"
                  description="Try another name, teacher or day."
                  action={
                    <Button
                      variant="secondary"
                      className="h-11"
                      onClick={() => {
                        setSearch("");
                        setTeacherId(null);
                      }}
                    >
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  title={period === "recent" ? "No logs yet" : "Nothing marked"}
                  description={
                    period === "recent"
                      ? "Activity will show up here when attendance is marked."
                      : "Nobody marked anything then. Try another day."
                  }
                />
              )
            ) : (
              byDay.map(([day, dayEntries], index) => (
                <DayLogs
                  // Open every day that has a match, and go back to the newest after.
                  key={`${day} ${filtering}`}
                  day={day}
                  entries={dayEntries}
                  defaultOpen={filtering || index === 0}
                />
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}
