
export type UserRole = 'admin' | 'staff' | 'parent';

export interface Gym {
  id: string;
  name: string;
  created_at: string;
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
}

export interface Class {
  id: string;
  gym_id: string;
  name: string;
  schedule: string;
  created_at: string;
}

export interface Enrollment {
  id: string;
  student_id: string;
  class_id: string;
  gym_id: string;
  created_at: string;
}

// JWT claims interface
export interface JWTClaims {
  role: UserRole;
  gym_id: string | null;
}
