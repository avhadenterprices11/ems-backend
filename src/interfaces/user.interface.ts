export interface User {
  id: string;
  first_name?: string;
  last_name?: string;
  email: string;
  phone?: string;
  profile_photo?: string;
  password_hash: string;
  role: string;
  organization?: string;
  job_title?: string;
  industry?: string;
  years_experience?: number;
  linkedin_url?: string;
  website_url?: string;
  university?: string;
  degree?: string;
  field_of_study?: string;
  graduation_year?: number;
  study_country?: string;
  record_status: string;
  public_visibility: string;
  show_on_website: boolean;
  allow_speaker_listing: boolean;
  allow_profile_in_emails: boolean;
  event_comms: boolean;
  awards_comms: boolean;
  newsletters: boolean;
  primary_classification?: string;
  secondary_roles?: string[];
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export interface UserCreateInput {
  email: string;
  password_hash: string;
  first_name?: string;
  last_name?: string;
  role?: string;
  primary_classification?: string;
}

export interface JWTPayload {
  sub: string;
  email: string;
}
