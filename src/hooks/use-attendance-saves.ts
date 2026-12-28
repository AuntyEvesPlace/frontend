"use client";

import { type Dispatch, type SetStateAction, useCallback, useRef, useState } from "react";
import { api, errorReason } from "@/lib/api";
import { applyChange } from "@/lib/attendance-merge";
import type { AttendanceChange, AttendanceDay, AttendanceStudent } from "@/lib/types";

interface AttendanceSave {
  date: string;
  /** As they were before the change. */
  student: AttendanceStudent;
  change: AttendanceChange;
}

export interface FailedSave extends AttendanceSave {
  reason: string;
}

/** One child on one day. */
export function saveKey(date: string, studentId: string): string {
  return `${date} ${studentId}`;
}

function without<T>(map: ReadonlyMap<string, T>, key: string): Map<string, T> {
  const next = new Map(map);
  next.delete(key);
  return next;
}

/**
 * Saves each child on their own, so marking one never blocks another. A failed save
 * puts the child back and is remembered, even after changing day, until it is
 * retried or dismissed.
 */
export function useAttendanceSaves(
  setData: Dispatch<SetStateAction<AttendanceDay | null>>,
) {
  const [saving, setSaving] = useState<ReadonlySet<string>>(new Set());
  const [failed, setFailed] = useState<ReadonlyMap<string, FailedSave>>(new Map());
  // Taps can come faster than renders, so this decides what is being saved.
  const savingNow = useRef(new Set<string>());
  const savesRef = useRef(0);

  const isSaving = useCallback(
    (date: string, studentId: string) => savingNow.current.has(saveKey(date, studentId)),
    [],
  );

  const save = async ({ date, student, change }: AttendanceSave) => {
    const key = saveKey(date, student.student_id);
    if (savingNow.current.has(key)) return;

    const show = (updated: AttendanceStudent) =>
      setData((prev) =>
        prev?.date === date
          ? {
              ...prev,
              students: prev.students.map((s) =>
                s.student_id === updated.student_id ? updated : s,
              ),
            }
          : prev,
      );
    const track = (active: boolean) => {
      if (active) savingNow.current.add(key);
      else savingNow.current.delete(key);
      savesRef.current += 1;
      setSaving(new Set(savingNow.current));
    };

    track(true);
    setFailed((prev) => without(prev, key));
    show(applyChange(student, change));
    try {
      show(
        await api<AttendanceStudent>(`/api/v1/attendance/${student.student_id}`, {
          method: "PUT",
          body: JSON.stringify({ date, ...change }),
        }),
      );
    } catch (e) {
      show(student);
      setFailed((prev) =>
        new Map(prev).set(key, { date, student, change, reason: errorReason(e) }),
      );
    } finally {
      track(false);
    }
  };

  const dismissFailed = () => setFailed(new Map());

  return { saving, failed, save, dismissFailed, isSaving, savesRef };
}
