import { supabase } from "@/lib/supabase";
import { invokeEdgeFn } from "./edge";
import type { InterviewsScheduleRequest, InterviewsScheduleResponse } from "@/types/edge.types";

export async function scheduleInterview(
  req: InterviewsScheduleRequest,
): Promise<InterviewsScheduleResponse> {
  return invokeEdgeFn<InterviewsScheduleRequest, InterviewsScheduleResponse>(
    "interviews-schedule",
    req,
  );
}

export async function loadMyInterviews() {
  const { data: student } = await supabase
    .from("students")
    .select("id")
    .maybeSingle();
  if (!student) return [];

  const { data, error } = await supabase
    .from("interviews")
    .select(`
      *,
      schools ( id, name, region_id )
    `)
    .eq("student_id", student.id)
    .order("scheduled_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function loadSchoolInterviews(schoolId: string) {
  const { data, error } = await supabase
    .from("interviews")
    .select(`
      *,
      students (
        id, first_name, last_name,
        profiles ( full_name, phone )
      )
    `)
    .eq("school_id", schoolId)
    .order("scheduled_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}
