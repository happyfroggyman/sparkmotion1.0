
export interface AttendanceRecord {
  id: string;
  class_id: string;
  student_id: string;
  date: string;
  status: string;
  notes?: string | null;
  created_at: string;
}

export interface TimeClockEntry {
  id: string;
  staff_id: string;
  clock_in: string;
  clock_out: string | null;
  date: string;
  status: 'active' | 'completed' | 'modified';
  notes: string | null;
  location_in: { lat: number; lng: number } | null;
  location_out: { lat: number; lng: number } | null;
  created_at: string | null;
  gym_id: string;
}
