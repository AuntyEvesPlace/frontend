"use client";

import { type FormEvent, useRef, useState } from "react";
import { UserMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { classColor } from "@/lib/class-colors";
import type { Student } from "@/lib/types";
import { cn } from "@/lib/utils";

interface StudentDialogProps {
  /** The student to edit, or null to add one. */
  student: Student | null;
  classes: string[];
  /** Class picked at first when adding. */
  defaultClass: string;
  onClose: () => void;
  onSaved: (student: Student) => void;
  onRemoved: (student: Student) => void;
}

/** Add, edit or remove one student. Mount it to open it. */
export function StudentDialog({
  student,
  classes,
  defaultClass,
  onClose,
  onSaved,
  onRemoved,
}: StudentDialogProps) {
  const [name, setName] = useState(student?.name ?? "");
  const [className, setClassName] = useState(student?.class_name ?? defaultClass);
  const [nextYear, setNextYear] = useState(student?.starts_next_year ?? false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [added, setAdded] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);

  const trimmed = name.trim();
  const unchanged =
    student !== null &&
    trimmed === student.name &&
    className === student.class_name &&
    nextYear === student.starts_next_year;
  const canSave = Boolean(trimmed && className) && !unchanged && !busy;

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : fallback);
    } finally {
      setBusy(false);
    }
  };

  const save = (addAnother: boolean) =>
    run(async () => {
      const saved = await api<Student>(
        student ? `/api/v1/students/${student.id}` : "/api/v1/students",
        {
          method: student ? "PATCH" : "POST",
          body: JSON.stringify({
            name: trimmed,
            class_name: className,
            // Once added, a student can only be brought forward to this year.
            ...(student && nextYear ? {} : { next_year: nextYear }),
          }),
        },
      );
      onSaved(saved);
      if (addAnother) {
        setAdded(
          `${saved.name} added to ${saved.class_name}${saved.starts_next_year ? " for next year" : ""}.`,
        );
        setName("");
        nameRef.current?.focus();
      } else {
        onClose();
      }
    }, "Couldn't save. Try again.");

  const remove = () =>
    run(async () => {
      if (!student) return;
      await api(`/api/v1/students/${student.id}`, { method: "DELETE" });
      onRemoved(student);
      onClose();
    }, "Couldn't remove. Try again.");

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (canSave) save(false);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent
        // Near the top on phones, so the keyboard doesn't cover the buttons.
        className="top-4 max-h-[calc(100dvh-2rem)] translate-y-0 overflow-y-auto sm:top-1/2 sm:-translate-y-1/2"
        // Opening a student to look shouldn't bring up the keyboard.
        onOpenAutoFocus={(e) => student && e.preventDefault()}
      >
        {student && confirmingRemove ? (
          <>
            <DialogHeader>
              <DialogTitle className="pr-6">Remove {student.name}?</DialogTitle>
              <DialogDescription>
                {student.name} ({student.class_name}) will no longer appear in attendance or on
                this page. Past attendance is kept.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              {error ? <ErrorBanner message={error} /> : null}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  className="h-11"
                  disabled={busy}
                  onClick={() => {
                    setError("");
                    setConfirmingRemove(false);
                  }}
                >
                  Keep
                </Button>
                <Button variant="destructive" className="h-11" disabled={busy} onClick={remove}>
                  {busy ? "Removing…" : "Remove"}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{student ? "Edit student" : "Add student"}</DialogTitle>
              <DialogDescription className="sr-only">
                Enter a name and choose a standard.
              </DialogDescription>
            </DialogHeader>
            <form className="space-y-4" onSubmit={onSubmit}>
              <div className="space-y-1.5">
                <Label htmlFor="name">Name</Label>
                <Input
                  ref={nameRef}
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="words"
                  spellCheck={false}
                  className="h-12 text-base"
                />
              </div>

              <div className="space-y-1.5" role="group" aria-labelledby="class-label">
                <div className="flex min-h-10 items-center justify-between gap-3">
                  <Label id="class-label" asChild>
                    <span>Standard</span>
                  </Label>
                  {!student || student.starts_next_year ? (
                    <div
                      className="grid grid-cols-2 gap-1 rounded-lg bg-stone-200/70 p-1"
                      role="group"
                      aria-label="School year"
                    >
                      {[
                        { label: "This year", value: false },
                        { label: "Next year", value: true },
                      ].map((option) => (
                        <button
                          key={option.label}
                          type="button"
                          aria-pressed={nextYear === option.value}
                          onClick={() => setNextYear(option.value)}
                          className={cn(
                            "h-9 whitespace-nowrap rounded-md px-1.5 text-[13px] font-semibold transition-colors min-[360px]:px-3 min-[360px]:text-sm",
                            nextYear === option.value
                              ? "bg-white text-maroon shadow-sm"
                              : "text-stone-600",
                          )}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {classes.map((c) => {
                    const selected = c === className;
                    const color = classColor(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setClassName(c)}
                        className={cn(
                          "h-11 rounded-lg border text-sm font-semibold transition-colors",
                          selected
                            ? cn("border-transparent text-white", color.bg)
                            : cn("border-border bg-white", color.text),
                        )}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
                {nextYear ? (
                  <p className="text-sm text-muted">
                    Joins attendance in {className} when the new school year starts.
                  </p>
                ) : null}
              </div>

              {error ? <ErrorBanner message={error} /> : null}
              {added && !error ? (
                <p role="status" className="text-sm font-medium text-stone-700">
                  {added}
                </p>
              ) : null}

              <div className="space-y-2">
                <Button type="submit" className="h-11 w-full" disabled={!canSave}>
                  {busy ? "Saving…" : student ? "Save changes" : "Add student"}
                </Button>
                {student ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 w-full text-dark-red"
                    disabled={busy}
                    onClick={() => {
                      setError("");
                      setConfirmingRemove(true);
                    }}
                  >
                    <UserMinus className="h-4 w-4" />
                    Remove {student.name.split(" ")[0]}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    className="h-11 w-full"
                    disabled={!canSave}
                    onClick={() => save(true)}
                  >
                    Add and enter another
                  </Button>
                )}
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
