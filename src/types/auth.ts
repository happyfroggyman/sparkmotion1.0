
export type AuthPortalType = 'default' | 'staff' | 'parent';

export interface UserProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  role: string;
  portal_type: AuthPortalType;
}
