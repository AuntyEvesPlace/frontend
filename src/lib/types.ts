export type TeacherRole = "admin" | "teacher";
export type TeacherAuthMode = "oauth" | "local" | "link";
export type AttendanceStatus = "absent" | "present_am" | "present_pm";

export interface Teacher {
  id: string;
  email: string | null;
  username?: string | null;
  auth_mode?: TeacherAuthMode;
  name: string;
  role: TeacherRole;
  active: boolean;
  created_at: string;
  last_login_at: string | null;
  can_manage_roles?: boolean;
}

export interface LoginLink {
  token: string;
  expires_at: string;
}

export interface PendingInvite {
  id: string;
  created_at: string;
  expires_at: string;
}

export interface DeviceSession {
  id: string;
  device: string;
  created_at: string;
  last_used_at: string;
}

export interface Student {
  id: string;
  name: string;
  class_name: string;
  active: boolean;
  created_at: string;
  deactivated_at: string | null;
  /** Added ahead: joins attendance, in this class, when the next school year starts. */
  starts_next_year: boolean;
}

export interface MarkedBy {
  id: string;
  name: string;
}

export type AttendanceLogEvent =
  | "status"
  | "needs_packed_lunch"
  | "absent_to_school"
  | "packed_lunch_recurrence";

export interface AttendanceStudent {
  student_id: string;
  name: string;
  class_name: string;
  status: AttendanceStatus;
  /** False until someone marks arrival. "absent" then only means "not checked yet". */
  status_checked: boolean;
  needs_packed_lunch: boolean;
  packed_lunch_recurring?: boolean;
  absent_to_school: boolean;
  marked_by: MarkedBy | null;
  marked_at: string | null;
}

/** What one tap changes. The backend works out the rest. */
export interface AttendanceChange {
  status?: AttendanceStatus;
  clear_status?: true;
  needs_packed_lunch?: boolean;
  absent_to_school?: boolean;
}

export interface AttendanceDay {
  date: string;
  is_holiday: boolean;
  students: AttendanceStudent[];
}

export interface AttendanceLog {
  id: string;
  date: string;
  student_id: string;
  student_name: string;
  teacher_id: string;
  teacher_name: string;
  event_type: AttendanceLogEvent;
  status: AttendanceStatus | null;
  flag_value: boolean | number | null;
  created_at: string;
  message: string;
}

export interface PackedLunchRecurrence {
  id: string;
  student_id: string;
  student_name: string;
  class_name: string;
  weekday: number;
  active: boolean;
  created_at: string;
  deactivated_at: string | null;
}

export interface ApiError {
  detail?: string;
}
