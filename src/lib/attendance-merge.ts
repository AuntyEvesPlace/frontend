import type { AttendanceChange, AttendanceDay, AttendanceStudent } from "@/lib/types";

/** Take the server's version, except for children who are still being saved. */
export function mergeAttendance(
  current: AttendanceDay,
  remote: AttendanceDay,
  isSaving: (studentId: string) => boolean,
): AttendanceDay {
  const currentById = new Map(current.students.map((s) => [s.student_id, s]));
  const students = remote.students.map((student) =>
    isSaving(student.student_id)
      ? (currentById.get(student.student_id) ?? student)
      : student,
  );
  return { ...remote, students };
}

/** How the child should look while the change is being saved. */
export function applyChange(
  student: AttendanceStudent,
  { clear_status, ...change }: AttendanceChange,
): AttendanceStudent {
  const next = { ...student, ...change };
  if (change.absent_to_school) next.needs_packed_lunch = false;
  if (change.status) next.status_checked = true;
  if (change.absent_to_school || clear_status) {
    next.status = "absent";
    next.status_checked = false;
  }
  return next;
}

export function attendanceStudentChanged(
  a: AttendanceStudent,
  b: AttendanceStudent,
): boolean {
  return (
    a.status !== b.status ||
    a.status_checked !== b.status_checked ||
    a.needs_packed_lunch !== b.needs_packed_lunch ||
    a.packed_lunch_recurring !== b.packed_lunch_recurring ||
    a.absent_to_school !== b.absent_to_school ||
    a.marked_by?.id !== b.marked_by?.id ||
    a.marked_at !== b.marked_at
  );
}

export function attendanceDayChanged(
  current: AttendanceDay,
  remote: AttendanceDay,
): boolean {
  if (current.students.length !== remote.students.length) return true;
  const remoteById = new Map(remote.students.map((s) => [s.student_id, s]));
  return current.students.some((s) => {
    const other = remoteById.get(s.student_id);
    return !other || attendanceStudentChanged(s, other);
  });
}
