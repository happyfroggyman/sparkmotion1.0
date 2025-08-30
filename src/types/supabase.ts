// ZNE - 08/30/2025
export type UserRole = 'admin' | 'staff' | 'parent';

export interface Gym {
  id: string;
  name: string;
  created_at?: string;
  code?: string;
  signup_code?: string;
  parent_signup_code?: string;
}

export interface User {
  id: string;
  email: string;
  role: UserRole;
  gym_id: string | null;
  first_name: string;
  last_name: string;
  created_at: string;
}

export interface Student {
  id: string;
  gym_id: string;
  parent_id: string | null;
  first_name: string;
  last_name: string;
  dob: string | null;
  created_at: string;
  avatar_url?: string | null;
  // Additional properties from the database
  date_of_birth?: string | null;
  gender?: string | null;
  skill_level?: string | null;
  medical_info?: string | null;
  parent_name?: string | null;
  relationship?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  notes?: string | null; // Added notes field to fix TypeScript error
}

export interface Class {
  id: string;
  gym_id: string;
  name: string;
  schedule: string;
  created_at: string;
  // Additional properties from the database schema
  day_of_week?: number;
  instructor_id?: string;
  start_time?: string;
  end_time?: string;
  capacity?: number;
  room?: string;
  level?: string;
  color?: string;
  title?: string;
}

export interface Enrollment {
  id: string;
  student_id: string;
  class_id: string;
  gym_id: string;
  created_at: string;
}

// Camp interface for the camps table
export interface Camp {
  id: string;
  name: string;
  gym_id: string;
  start_date: string;
  end_date: string;
  capacity: number;
  enrolled: number;
  description: string | null;
  created_at: string;
}

// Define the Event interface for the events table
export interface Event {
  id: string;
  gym_id: string;
  name: string;
  type: string;
  date: string;
  start_time: string;
  end_time: string;
  description: string | null;
  max_participants: number;
  location: string;
  created_at?: string;
}

// JWT claims interface
export interface JWTClaims {
  role: UserRole;
  gym_id: string | null;
}

// Add the Message interface for the chat system
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}
