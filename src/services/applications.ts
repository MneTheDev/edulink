import { supabase } from "@/lib/supabase";
import { invokeEdgeFn } from "./edge";
import type {
  ApplicationsSubmitRequest,
  ApplicationsSubmitResponse,
  ApplicationsReviewStatusRequest,
  ApplicationsReviewStatusResponse,
} from "@/types/edge.types";

/** Submit a new application (or resubmit a draft) with ranked school preferences */
export async function submitApplication(
  req: ApplicationsSubmitRequest,
): Promise<ApplicationsSubmitResponse> {
  return invokeEdgeFn<ApplicationsSubmitRequest, ApplicationsSubmitResponse>(
    "applications-submit",
    req,
  );
}

/** Update application status — school admin or gov admin only */
export async function reviewApplicationStatus(
  req: ApplicationsReviewStatusRequest,
): Promise<ApplicationsReviewStatusResponse> {
  return invokeEdgeFn<ApplicationsReviewStatusRequest, ApplicationsReviewStatusResponse>(
    "applications-review-status",
    req,
  );
}

/** Load the current student's application for the active academic year */
export async function loadMyApplication() {
  const { data: student } = await supabase
    .from("students")
    .select("id")
    .maybeSingle();
  if (!student) return null;

  const { data, error } = await supabase
    .from("applications")
    .select(`
      *,
      application_preferences (
        id, school_id, preference_rank, outcome, decided_at,
        schools ( id, name, code, region_id, type, ownership, is_boarding, capacity_default )
      ),
      documents ( id, document_type, file_path, file_name, file_size_bytes, status, uploaded_at ),
      interviews ( id, scheduled_at, duration_minutes, location, status, outcome_notes )
    `)
    .eq("student_id", student.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/** Load all applications for a school — school admin use */
export async function loadSchoolApplications(schoolId: string) {
  const { data, error } = await supabase
    .from("application_preferences")
    .select(`
      id, preference_rank, outcome,
      applications (
        id, status, submitted_at, created_at,
        students (
          id, first_name, last_name, national_id, gender,
          profiles ( full_name, phone )
        )
      )
    `)
    .eq("school_id", schoolId)
    .order("preference_rank", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

/** Save application draft to Supabase (creates/updates student row too) */
export async function saveStudentDetails(details: {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  national_id: string;
  gender: string;
  region_id: string;
  address: string;
  city: string;
  primary_school?: string;
}) {
  const { data: student, error } = await supabase
    .from("students")
    .update(details)
    .not("profile_id", "is", null)
    .select("id")
    .single();
  if (error) throw error;
  return student;
}

/** Save parent/guardian details */
export async function saveParentDetails(details: {
  full_name: string;
  relationship: string;
  phone: string;
  email?: string;
  occupation?: string;
  national_id?: string;
}) {
  const { data, error } = await supabase
    .from("parents")
    .update(details)
    .not("profile_id", "is", null)
    .select("id")
    .single();
  if (error) throw error;
  return data;
}
