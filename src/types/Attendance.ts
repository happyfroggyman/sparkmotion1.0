
export interface AttendanceRecord {
  id: string;
  class_id: string;
  student_id: string;
  date: string;
  status: string;
  notes?: string | null;
  created_at: string;
}
