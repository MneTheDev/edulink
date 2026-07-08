// Types matching each Edge Function's request/response contract

export type AuthOnboardingRequest = {
  full_name?: string | null;
  phone?: string | null;
  role?: "student" | "parent" | "school_admin" | "gov_admin" | "system_admin";
};
export type AuthOnboardingResponse = { ok: boolean; user_id: string; role: string };

export type ApplicationsSubmitRequest = {
  school_ids: string[];         // ordered — index 0 = first choice
  academic_year_id?: string;
};
export type ApplicationsSubmitResponse = {
  ok: boolean;
  application_id: string;
  status: string;
};

/** Shared required fields for every review action */
type ReviewStatusBase = {
  /** REQUIRED — always. school_id is resolved server-side from this PK. */
  preference_id: string;
  /** REQUIRED — cross-checked against the preference to confirm ownership. */
  application_id: string;
  notes?: string;
};

/** Move a single preference to under_review / rejected / waitlisted */
export type ReviewNonAcceptRequest = ReviewStatusBase & {
  new_status: "under_review" | "rejected" | "waitlisted";
  /** Shown to the student in the auto-sent notification. */
  rejection_reason?: string;
};

/**
 * Accept one preference.
 * The Edge Function atomically:
 *   1. Sets the target preference outcome → "accepted"
 *   2. Sets all OTHER non-terminal preferences → "rejected"
 *   3. Derives application.status from the resulting preference outcomes
 */
export type ReviewAcceptRequest = ReviewStatusBase & {
  new_status: "accepted";
};

/** Union accepted by the applications-review-status Edge Function */
export type ApplicationsReviewStatusRequest =
  | ReviewNonAcceptRequest
  | ReviewAcceptRequest;

export type ApplicationsReviewStatusResponse = {
  ok: boolean;
  /** The outcome written to the target preference row */
  preference_outcome: "under_review" | "accepted" | "rejected" | "waitlisted";
  /** The derived application.status after all preference writes */
  application_status: "under_review" | "accepted" | "rejected" | "waitlisted";
};

export type InterviewsScheduleRequest = {
  application_id: string;
  scheduled_at: string;
  duration_minutes?: number;
  location?: string;
  interviewer_id?: string;
};
export type InterviewsScheduleResponse = { ok: boolean; interview_id: string };

export type DocumentsRegisterRequest = {
  application_id: string;
  document_type: "transcript" | "identity_proof" | "birth_certificate" | "recommendation" | "other";
  file_path: string;
  file_name?: string;
  file_size_bytes?: number | null;
  mime_type?: string;
};
export type DocumentsRegisterResponse = { ok: boolean; document_id: string };

export type NotificationsSendRequest = {
  user_id: string;
  notification_type: "application_update" | "interview_update" | "document_request" | "offer_issued" | "deadline_reminder" | "system";
  title: string;
  message?: string;
  channel?: "in_app" | "sms" | "email";
};

export type AuditLogRequest = {
  action: string;
  entity_type?: string | null;
  entity_id?: string | null;
  school_id?: string | null;
  before_data?: Record<string, unknown> | null;
  after_data?: Record<string, unknown> | null;
  metadata?: Record<string, unknown>;
};
