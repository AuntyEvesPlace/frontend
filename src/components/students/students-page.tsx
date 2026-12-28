"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { StudentDialog } from "@/components/students/student-dialog";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorBanner } from "@/components/ui/error-banner";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { ALL_CLASSES, StudentFinder } from "@/components/ui/student-finder";
import { useListTop } from "@/hooks/use-list-top";
import { api } from "@/lib/api";
import { classColor } from "@/lib/class-colors";
import { sortByClassOrder, useClasses } from "@/lib/classes";
import { matchesName } from "@/lib/search";
import type { Student } from "@/lib/types";
import { cn } from "@/lib/utils";

const GRADUATED = "Graduated";

const childCount = (n: number) => `${n} ${n === 1 ? "child" : "children"}`;

export function StudentsPage() {
  const { classes } = useClasses();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [showGraduated, setShowGraduated] = useState(false);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState(ALL_CLASSES);
  const { finderRef, listRef } = useListTop(search, classFilter);
  /** A student to edit, "new" to add one, or null when the dialog is closed. */
  const [editing, setEditing] = useState<Student | "new" | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setStudents(await api<Student[]>("/api/v1/students?include_graduated=true"));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Try again in a moment.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onSaved = (saved: Student) =>
    setStudents((prev) =>
      [...prev.filter((s) => s.id !== saved.id), saved].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    );

  const onRemoved = (removed: Student) =>
    setStudents((prev) => prev.filter((s) => s.id !== removed.id));

  const graduates = students.filter((s) => s.class_name === GRADUATED);
  const current = students.filter((s) => s.class_name !== GRADUATED);
  // Falls back to the current list once the last graduate is moved or removed.
  const viewingGraduated = showGraduated && graduates.length > 0;
  const roster = viewingGraduated ? graduates : current;

  const matches = roster.filter((s) => matchesName(s.name, search));
  const visible =
    viewingGraduated || classFilter === ALL_CLASSES
      ? matches
      : matches.filter((s) => s.class_name === classFilter);
  const matchesElsewhere = matches.length - visible.length;

  const byClass = new Map<string, Student[]>();
  for (const student of visible) {
    byClass.set(student.class_name, [...(byClass.get(student.class_name) ?? []), student]);
  }
  const groups = sortByClassOrder([...byClass.keys()], classes);

  const addButton = (
    <Button onClick={() => setEditing("new")} className="h-11" disabled={classes.length === 0}>
      <Plus className="h-4 w-4" />
      Add student
    </Button>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students"
        description={loading || loadError ? "\u00a0" : childCount(current.length)}
        action={addButton}
      />

      {graduates.length > 0 ? (
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-stone-200/70 p-1">
          {[
            { label: "Current", count: current.length, graduated: false },
            { label: "Graduated", count: graduates.length, graduated: true },
          ].map((tab) => (
            <button
              key={tab.label}
              type="button"
              aria-pressed={viewingGraduated === tab.graduated}
              onClick={() => setShowGraduated(tab.graduated)}
              className={cn(
                "h-10 rounded-md text-sm font-semibold transition-colors",
                viewingGraduated === tab.graduated
                  ? "bg-white text-maroon shadow-sm"
                  : "text-stone-600",
              )}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      ) : null}

      {!loading && roster.length > 0 ? (
        <StudentFinder
          ref={finderRef}
          search={search}
          onSearchChange={setSearch}
          classFilter={classFilter}
          onClassFilterChange={setClassFilter}
          classes={viewingGraduated ? [] : classes}
        />
      ) : null}

      {loading ? (
        <ListSkeleton count={3} />
      ) : loadError ? (
        <div className="space-y-3">
          <ErrorBanner message={`Couldn't load students. ${loadError}`} />
          <Button variant="secondary" className="h-11" onClick={load}>
            Try again
          </Button>
        </div>
      ) : roster.length === 0 ? (
        <EmptyState
          title="No students yet"
          description="Add your first child to start tracking attendance."
          action={addButton}
        />
      ) : (
        <div ref={listRef} className="space-y-5">
          {visible.length === 0 ? (
            <EmptyState
              title="No matches"
              description={
                matchesElsewhere > 0
                  ? `Nobody in ${classFilter} matches.`
                  : "Try a different name or standard."
              }
              action={
                matchesElsewhere > 0 ? (
                  <Button variant="secondary" onClick={() => setClassFilter(ALL_CLASSES)}>
                    Show {matchesElsewhere} in other classes
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearch("");
                      setClassFilter(ALL_CLASSES);
                    }}
                  >
                    Clear filters
                  </Button>
                )
              }
            />
          ) : null}

          {groups.map((className) => (
            <section
              key={className}
              className="overflow-hidden rounded-xl border border-stone-200 bg-white"
            >
              <div
                className={cn(
                  "flex items-center justify-between gap-2 px-4 py-2 text-white",
                  classColor(className).bg,
                )}
              >
                <h2 className="text-base font-semibold">{className}</h2>
                <span className="text-sm">{childCount(byClass.get(className)!.length)}</span>
              </div>
              <ul className="divide-y divide-stone-200">
                {byClass.get(className)!.map((student) => (
                  <li key={student.id}>
                    <button
                      type="button"
                      aria-label={`Edit ${student.name}${student.starts_next_year ? ", starts next year" : ""}`}
                      onClick={() => setEditing(student)}
                      className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-stone-50 active:bg-stone-100"
                    >
                      <span className="min-w-0 break-words font-medium text-stone-900">
                        {student.name}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        {student.starts_next_year ? (
                          <span className="rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-semibold text-stone-700">
                            Next year
                          </span>
                        ) : null}
                        <ChevronRight className="h-4 w-4 text-stone-400" aria-hidden />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {editing ? (
        <StudentDialog
          student={editing === "new" ? null : editing}
          classes={
            editing !== "new" && editing.class_name === GRADUATED
              ? [...classes, GRADUATED]
              : classes
          }
          defaultClass={classFilter !== ALL_CLASSES ? classFilter : (classes[0] ?? "")}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
          onRemoved={onRemoved}
        />
      ) : null}
    </div>
  );
}
