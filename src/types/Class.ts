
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
  class_type_id?: string;
  
  // Add the new fields for recurring classes
  is_recurring: boolean;
  day_of_week?: string;
}
