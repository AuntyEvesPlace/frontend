"use client";

import { Clock3, Clock9, Repeat, School, UserX, Utensils } from "lucide-react";
import type { AttendanceChange, AttendanceStatus, AttendanceStudent } from "@/lib/types";
import { statusAriaLabel } from "@/lib/attendance-status";
import { cn, formatDayMonth, formatTime, isoDay, todayIso } from "@/lib/utils";

const CARD_SHELL =
  "rounded-xl border px-4 py-4 transition-colors duration-200";

const ACTION_BTN =
  "flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center text-sm font-semibold leading-tight transition-colors active:scale-[0.98] disabled:cursor-not-allowed";

const ACTION_BTN_IDLE = "border-border bg-stone-50 text-stone-700 hover:bg-white";

const SEGMENTS: {
  status: AttendanceStatus;
  icon: typeof UserX;
  shortLabel: string;
  label: string;
}[] = [
  { status: "absent", icon: UserX, shortLabel: "Absent", label: "Absent" },
  {
    status: "present_am",
    icon: Clock9,
    shortLabel: "Before 12",
    label: "Present before 12",
  },
  {
    status: "present_pm",
    icon: Clock3,
    shortLabel: "After 12",
    label: "Present after 12",
  },
];

function cardAccent(student: AttendanceStudent, isHoliday: boolean): string {
  if (!isHoliday) {
    if (student.absent_to_school) {
      return "border-stone-300 bg-stone-50 shadow-[inset_4px_0_0_0_#78716c]";
    }
    if (student.needs_packed_lunch) {
      return "border-red-100 bg-white shadow-[inset_4px_0_0_0_var(--color-maroon)]";
    }
    return "border-red-100 bg-white";
  }

  if (student.status === "present_am") {
    return "border-red-100 bg-white shadow-[inset_4px_0_0_0_var(--color-maroon)]";
  }
  if (student.status === "present_pm") {
    return "border-red-100 bg-white shadow-[inset_4px_0_0_0_var(--color-present-pm)]";
  }
  if (student.status_checked) {
    return "border-stone-300 bg-stone-50 shadow-[inset_4px_0_0_0_#78716c]";
  }
  return "border-red-100 bg-white";
}

function selectedButtonClass(
  kind: "absent" | "maroon" | "stone" | "pm",
  selected: boolean,
): string {
  if (!selected) return ACTION_BTN_IDLE;
  switch (kind) {
    case "absent":
      return "border-stone-300 bg-stone-200 text-stone-800";
    case "maroon":
      return "border-maroon bg-maroon text-white";
    case "stone":
      return "border-stone-700 bg-stone-700 text-white";
    case "pm":
      return "border-present-pm bg-present-pm text-white";
  }
}

/** Who last changed this child's day, and when. */
function markedLine(student: AttendanceStudent, isHoliday: boolean): string {
  const { marked_by, marked_at } = student;
  const marked = isHoliday
    ? student.status_checked
    : student.needs_packed_lunch || student.absent_to_school;

  if (isHoliday && !marked) return "Not marked yet";
  if (!marked_by || !marked_at) {
    if (!marked) return "Not marked yet";
    // Also covers lunches set before the app recorded who set them.
    return student.packed_lunch_recurring ? "Weekly packed lunch" : "Marked";
  }

  const day = isoDay(new Date(marked_at));
  const when = day === todayIso() ? "" : ` on ${formatDayMonth(day)}`;
  return `${marked ? "Marked" : "Changed"} by ${marked_by.name}${when} at ${formatTime(marked_at)}`;
}

interface StudentCardProps {
  student: AttendanceStudent;
  onChange: (change: AttendanceChange) => void;
  /** Holiday days show Absent / Before 12 / After 12. School days hide them. */
  showAttendance: boolean;
  attendanceEditable: boolean;
  saving: boolean;
  /** Set when the last change to this child wasn't saved. */
  failedReason?: string;
  onRetry: () => void;
}

export function StudentCard({
  student,
  onChange,
  showAttendance,
  attendanceEditable,
  saving,
  failedReason,
  onRetry,
}: StudentCardProps) {
  const noLunch = student.absent_to_school;
  const canMarkAttendance = showAttendance && attendanceEditable && !saving;

  return (
    <div
      className={cn(CARD_SHELL, cardAccent(student, showAttendance), saving && "opacity-70")}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className={cn(
              "break-words text-lg font-semibold leading-tight",
              noLunch && !showAttendance ? "text-stone-500" : "text-stone-900",
            )}
          >
            {student.name}
          </p>
          <p className="mt-0.5 text-sm text-muted">
            {saving ? "Saving…" : markedLine(student, showAttendance)}
          </p>
        </div>
        {student.status_checked && canMarkAttendance ? (
          <button
            type="button"
            aria-label={`Clear the mark for ${student.name}`}
            className="-mr-2 -mt-2 h-11 shrink-0 px-2 text-sm font-semibold text-stone-600"
            onClick={() => onChange({ clear_status: true })}
          >
            Clear
          </button>
        ) : null}
      </div>

      {failedReason ? (
        <div
          role="alert"
          className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-absent py-1 pl-3 text-sm text-dark-red"
        >
          <span>
            <span className="font-semibold">Not saved.</span> {failedReason}
          </span>
          <button
            type="button"
            className="h-11 shrink-0 px-3 font-semibold underline"
            onClick={onRetry}
          >
            Try again
          </button>
        </div>
      ) : null}

      {!showAttendance ? (
        <div
          className="mt-3 grid grid-cols-2 gap-2"
          role="group"
          aria-label={`${student.name} school day marks`}
        >
          <button
            type="button"
            disabled={saving}
            aria-pressed={student.needs_packed_lunch}
            title={
              student.packed_lunch_recurring
                ? "Packed lunch (every week)"
                : "Packed lunch"
            }
            onClick={() =>
              onChange(
                noLunch
                  ? { absent_to_school: false, needs_packed_lunch: true }
                  : { needs_packed_lunch: !student.needs_packed_lunch },
              )
            }
            className={cn(
              ACTION_BTN,
              selectedButtonClass("maroon", student.needs_packed_lunch),
              student.packed_lunch_recurring &&
                !student.needs_packed_lunch &&
                "ring-2 ring-maroon/30 ring-offset-1",
            )}
          >
            <Utensils className="h-5 w-5 shrink-0" aria-hidden />
            <span className="flex items-center gap-1 whitespace-nowrap">
              Lunch
              {student.packed_lunch_recurring ? (
                <Repeat className="h-3.5 w-3.5 shrink-0" aria-hidden />
              ) : null}
            </span>
          </button>
          <button
            type="button"
            disabled={saving}
            aria-pressed={noLunch}
            title="No lunch"
            onClick={() => onChange({ absent_to_school: !noLunch })}
            className={cn(
              ACTION_BTN,
              selectedButtonClass("stone", noLunch),
            )}
          >
            <School className="h-5 w-5 shrink-0" aria-hidden />
            <span className="whitespace-nowrap">No lunch</span>
          </button>
        </div>
      ) : (
        <>
          <div
            className="mt-3 grid grid-cols-3 gap-2"
            role="group"
            aria-label={`${student.name} attendance`}
          >
            {SEGMENTS.map(({ status, icon: Icon, shortLabel, label }) => {
              const selected = student.status_checked && student.status === status;
              const kind =
                status === "absent"
                  ? "absent"
                  : status === "present_am"
                    ? "maroon"
                    : "pm";
              return (
                <button
                  key={status}
                  type="button"
                  disabled={!canMarkAttendance}
                  title={!attendanceEditable ? "Mark arrival on the day" : label}
                  aria-label={label}
                  aria-pressed={selected}
                  onClick={() => {
                    if (!selected) onChange({ status });
                  }}
                  className={cn(
                    ACTION_BTN,
                    selectedButtonClass(kind, selected),
                    !canMarkAttendance && "opacity-50 hover:bg-stone-50",
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden />
                  <span className="whitespace-nowrap">{shortLabel}</span>
                </button>
              );
            })}
          </div>
          {!attendanceEditable ? (
            <p className="mt-2 text-sm text-muted">Mark arrival on the day</p>
          ) : null}
          <p className="sr-only">
            Current status:{" "}
            {student.status_checked ? statusAriaLabel(student.status) : "Not marked yet"}
          </p>
        </>
      )}
    </div>
  );
}
