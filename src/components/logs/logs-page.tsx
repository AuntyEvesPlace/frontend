"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, Clock3, Clock9, School, UserRound, Utensils } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { api } from "@/lib/api";
import { statusLogLabel } from "@/lib/attendance-status";
import type { AttendanceLog, AttendanceLogEvent } from "@/lib/types";
import { cn, formatDate, formatTime } from "@/lib/utils";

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
  switch (log.event_type ?? "status") {
    case "packed_lunch_recurrence":
      return Number(log.flag_value) < 0
        ? "stopped weekly packed lunch"
        : "set weekly packed lunch";
    case "needs_packed_lunch":
      return log.flag_value ? "set packed lunch" : "cleared packed lunch";
    case "absent_to_school":
      return log.flag_value ? "marked no lunch" : "cleared no lunch";
    default:
      return `marked as ${statusLogLabel(log.status ?? "absent")}`;
  }
}

/**
 * The entry that sums up a child's day: the newest one. Marking "no lunch" also
 * writes an "absent" entry straight after, so prefer the "no lunch" one then.
 */
function latestEntry(entries: AttendanceLog[]): AttendanceLog {
  const [latest] = entries;
  if ((latest.event_type ?? "status") !== "status" || latest.status !== "absent") {
    return latest;
  }
  const noLunch = entries.find(
    (e) =>
      e.event_type === "absent_to_school" &&
      e.flag_value &&
      e.teacher_id === latest.teacher_id &&
      Date.parse(latest.created_at) - Date.parse(e.created_at) < 5000,
  );
  return noLunch ?? latest;
}

function ChildLogs({ entries }: { entries: AttendanceLog[] }) {
  const [open, setOpen] = useState(false);
  const latest = latestEntry(entries);
  const hasMore = entries.length > 1;

  const row = (
    <>
      <LogIcon log={latest} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-stone-900">
          {latest.student_name}
        </span>
        <span className="block text-xs leading-snug text-muted">
          {latest.teacher_name} {actionText(latest)}, {formatTime(latest.created_at)}
        </span>
      </span>
      {hasMore ? (
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted">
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
                {log.event_type === "packed_lunch_recurrence" ? (
                  log.message
                ) : (
                  <>
                    <span className="font-semibold text-maroon">{log.teacher_name}</span>{" "}
                    {actionText(log)}
                  </>
                )}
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
          <span className="block text-sm font-semibold text-maroon">{formatDate(day)}</span>
          <span className="block text-xs text-muted">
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

export function LogsPage() {
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query =
        from && to
          ? `/api/v1/attendance/logs?from=${from}&to=${to}`
          : "/api/v1/attendance/logs";
      const data = await api<AttendanceLog[]>(query);
      setLogs(data);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const byDay = useMemo(() => {
    const map = new Map<string, AttendanceLog[]>();
    for (const log of logs) {
      const list = map.get(log.date) ?? [];
      list.push(log);
      map.set(log.date, list);
    }
    for (const [, entries] of map) {
      entries.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    return [...map.entries()].sort(([a], [b]) => b.localeCompare(a));
  }, [logs]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance logs"
        description="Who marked whom, and when."
      />

      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="from-date">From</Label>
            <Input
              id="from-date"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-11"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="to-date">To</Label>
            <Input
              id="to-date"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-11"
            />
          </div>
        </div>
        {(from || to) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-dark-red"
            onClick={() => {
              setFrom("");
              setTo("");
            }}
          >
            Clear dates
          </Button>
        )}
      </div>

      {loading ? (
        <ListSkeleton count={2} itemClassName="h-28" />
      ) : byDay.length === 0 ? (
        <EmptyState
          title="No logs yet"
          description={
            from || to
              ? "Nothing in this date range. Try clearing the filters."
              : "Activity will show up here when attendance is marked."
          }
        />
      ) : (
        <div className="space-y-3">
          {byDay.map(([day, entries], index) => (
            <DayLogs key={day} day={day} entries={entries} defaultOpen={index === 0} />
          ))}
        </div>
      )}
    </div>
  );
}
