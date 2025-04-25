
export interface Class {
  id: string;
  gym_id: string;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  instructor: string;
  max_students: number;
  created_at: string;
  schedule?: string;
  
  // For compatibility with the legacy schema
  title?: string;
  instructor_id?: string;
  day_of_week?: number;
  capacity?: number;
  room?: string;
  level?: string;
  color?: string;
}
