// Auto-generated types mirroring supabase/migrations/000_init.sql
// Regenerate with: supabase gen types typescript --linked > src/types/database.types.ts

export type UserRole = "student" | "parent" | "school_admin" | "gov_admin" | "system_admin";
export type ApplicationStatus = "draft" | "submitted" | "under_review" | "accepted" | "rejected" | "waitlisted" | "withdrawn";
export type InterviewStatus = "scheduled" | "completed" | "cancelled" | "no_show" | "rescheduled";
export type DocumentType = "transcript" | "identity_proof" | "birth_certificate" | "recommendation" | "other";
export type NotificationType = "application_update" | "interview_update" | "document_request" | "offer_issued" | "deadline_reminder" | "system";
export type GenderType = "male" | "female" | "other" | "prefer_not_to_say";
export type SchoolType = "junior_secondary" | "senior_secondary" | "combined";
export type SchoolOwnership = "government" | "mission" | "private";
export type PreferenceOutcome = "pending" | "offered" | "accepted" | "rejected" | "waitlisted" | "withdrawn";
export type Json = Record<string, unknown>;

export interface Database {
  public: {
    Tables: {
      regions: {
        Row: { id: string; name: string; code: string; created_at: string };
        Insert: { id?: string; name: string; code: string };
        Update: { name?: string; code?: string };
      };
      academic_years: {
        Row: {
          id: string; label: string;
          application_open: string; application_close: string;
          results_date: string | null; is_active: boolean; created_at: string;
        };
        Insert: { id?: string; label: string; application_open: string; application_close: string; results_date?: string | null; is_active?: boolean };
        Update: { label?: string; application_open?: string; application_close?: string; results_date?: string | null; is_active?: boolean };
      };
      profiles: {
        Row: { id: string; role: UserRole; full_name: string | null; phone: string | null; avatar_url: string | null; created_at: string; updated_at: string };
        Insert: { id: string; role?: UserRole; full_name?: string | null; phone?: string | null };
        Update: { role?: UserRole; full_name?: string | null; phone?: string | null; avatar_url?: string | null };
      };
      schools: {
        Row: {
          id: string; name: string; code: string; region_id: string | null;
          type: SchoolType; ownership: SchoolOwnership;
          email: string | null; phone: string | null; physical_address: string | null;
          is_boarding: boolean; capacity_default: number; principal_name: string | null;
          gps_lat: number | null; gps_lng: number | null;
          created_at: string; deleted_at: string | null;
        };
        Insert: { id?: string; name: string; code: string; region_id?: string | null; type?: SchoolType; ownership?: SchoolOwnership; is_boarding?: boolean; capacity_default?: number };
        Update: { name?: string; email?: string | null; phone?: string | null; physical_address?: string | null; is_boarding?: boolean; capacity_default?: number; deleted_at?: string | null };
      };
      school_capacities: {
        Row: { id: string; school_id: string; academic_year_id: string; total_capacity: number; reserved_seats: number; filled_seats: number; updated_at: string };
        Insert: { id?: string; school_id: string; academic_year_id: string; total_capacity: number; reserved_seats?: number };
        Update: { total_capacity?: number; reserved_seats?: number; filled_seats?: number };
      };
      school_admins: {
        Row: { id: string; school_id: string; user_id: string; created_at: string };
        Insert: { id?: string; school_id: string; user_id: string };
        Update: never;
      };
      students: {
        Row: {
          id: string; profile_id: string | null;
          first_name: string | null; last_name: string | null;
          date_of_birth: string | null; national_id: string | null;
          gender: GenderType | null; region_id: string | null;
          address: string | null; city: string | null;
          primary_school: string | null; grade7_year: number | null;
          created_at: string; updated_at: string;
        };
        Insert: { id?: string; profile_id?: string | null; first_name?: string | null; last_name?: string | null; date_of_birth?: string | null; national_id?: string | null; gender?: GenderType | null; region_id?: string | null; address?: string | null; city?: string | null };
        Update: { first_name?: string | null; last_name?: string | null; date_of_birth?: string | null; national_id?: string | null; gender?: GenderType | null; region_id?: string | null; address?: string | null; city?: string | null; primary_school?: string | null; grade7_year?: number | null };
      };
      parents: {
        Row: { id: string; profile_id: string | null; full_name: string | null; relationship: string | null; phone: string | null; email: string | null; occupation: string | null; national_id: string | null; created_at: string };
        Insert: { id?: string; profile_id?: string | null; full_name?: string | null; relationship?: string | null; phone?: string | null; email?: string | null };
        Update: { full_name?: string | null; relationship?: string | null; phone?: string | null; email?: string | null; occupation?: string | null; national_id?: string | null };
      };
      parent_student_relationships: {
        Row: { id: string; parent_id: string; student_id: string; created_at: string };
        Insert: { id?: string; parent_id: string; student_id: string };
        Update: never;
      };
      applications: {
        Row: {
          id: string; student_id: string; academic_year_id: string;
          status: ApplicationStatus; submitted_at: string | null;
          reviewed_at: string | null; reviewed_by_user_id: string | null;
          rejection_reason: string | null; notes: string | null;
          created_by_user_id: string; created_at: string; updated_at: string;
        };
        Insert: { id?: string; student_id: string; academic_year_id: string; status?: ApplicationStatus; created_by_user_id: string; submitted_at?: string | null };
        Update: { status?: ApplicationStatus; submitted_at?: string | null; reviewed_at?: string | null; reviewed_by_user_id?: string | null; rejection_reason?: string | null; notes?: string | null };
      };
      application_preferences: {
        Row: { id: string; application_id: string; school_id: string; preference_rank: number; outcome: PreferenceOutcome; decided_at: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; application_id: string; school_id: string; preference_rank: number; outcome?: PreferenceOutcome };
        Update: { outcome?: PreferenceOutcome; decided_at?: string | null };
      };
      interviews: {
        Row: { id: string; application_id: string; school_id: string; student_id: string; interviewer_id: string | null; scheduled_at: string; duration_minutes: number; location: string | null; status: InterviewStatus; outcome_notes: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; application_id: string; school_id: string; student_id: string; scheduled_at: string; duration_minutes?: number; location?: string | null; interviewer_id?: string | null };
        Update: { scheduled_at?: string; status?: InterviewStatus; outcome_notes?: string | null; location?: string | null };
      };
      documents: {
        Row: { id: string; application_id: string; student_id: string; school_id: string; document_type: DocumentType; file_path: string; file_name: string | null; file_size_bytes: number | null; mime_type: string | null; status: string; verified_by_user_id: string | null; verified_at: string | null; rejection_note: string | null; uploaded_by_user_id: string; uploaded_at: string };
        Insert: { id?: string; application_id: string; student_id: string; school_id: string; document_type: DocumentType; file_path: string; file_name?: string | null; file_size_bytes?: number | null; mime_type?: string | null; uploaded_by_user_id: string };
        Update: { status?: string; verified_by_user_id?: string | null; verified_at?: string | null; rejection_note?: string | null };
      };
      notifications: {
        Row: { id: string; user_id: string; notification_type: NotificationType; title: string; message: string | null; channel: string; status: string; provider_id: string | null; read_at: string | null; sent_at: string | null; created_at: string };
        Insert: { id?: string; user_id: string; notification_type: NotificationType; title: string; message?: string | null; channel?: string };
        Update: { status?: string; read_at?: string | null };
      };
      audit_logs: {
        Row: { id: string; actor_user_id: string | null; school_id: string | null; action: string; entity_type: string | null; entity_id: string | null; before_data: Json | null; after_data: Json | null; metadata: Json; ip_address: string | null; created_at: string };
        Insert: { id?: string; actor_user_id?: string | null; school_id?: string | null; action: string; entity_type?: string | null; entity_id?: string | null; before_data?: Json | null; after_data?: Json | null; metadata?: Json };
        Update: never;
      };
    };
    Functions: {
      is_school_admin: { Args: { p_school_id: string }; Returns: boolean };
      my_student_id: { Args: Record<string, never>; Returns: string };
      my_role: { Args: Record<string, never>; Returns: UserRole };
    };
  };
}
