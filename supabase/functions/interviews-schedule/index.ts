import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { handleCors } from "../_shared/cors.ts";
import { makeAdminClient, requireAuth, jsonError, jsonOk } from "../_shared/auth.ts";
import { sendMtnSms } from "../_shared/mtn_sms.ts";
import { invalidate } from "../_shared/cache.ts";

type ScheduleRequest = {
  application_id: string;
  scheduled_at: string;          // ISO 8601
  duration_minutes?: number;
  location?: string;
  interviewer_id?: string;
};

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  const admin = makeAdminClient();
  const auth = await requireAuth(req, admin);
  if (auth instanceof Response) return auth;
  const { userId } = auth;

  const body = (await req.json()) as ScheduleRequest;
  if (!body.application_id) return jsonError("application_id is required");
  if (!body.scheduled_at)   return jsonError("scheduled_at is required");

  // Validate date is in the future
  if (new Date(body.scheduled_at) <= new Date()) {
    return jsonError("scheduled_at must be in the future");
  }

  // 1. Load application
  const { data: app, error: appErr } = await admin
    .from("applications")
    .select("id, status, student_id, academic_year_id")
    .eq("id", body.application_id)
    .single();
  if (appErr || !app) return jsonError("Application not found", 404);
  if (!["submitted", "under_review", "accepted"].includes(app.status)) {
    return jsonError(`Cannot schedule interview for application in status: ${app.status}`);
  }

  // 2. Get school_id from first preference
  const { data: pref } = await admin
    .from("application_preferences")
    .select("school_id")
    .eq("application_id", body.application_id)
    .order("preference_rank", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!pref) return jsonError("No school preferences found on this application");

  // 3. Caller must be school_admin
  const isAdmin = await admin
    .rpc("is_school_admin", { p_school_id: pref.school_id })
    .then((r) => r.data === true);
  if (!isAdmin) return jsonError("Not authorized: school_admin required", 403);

  // 4. Upsert interview (one per application)
  const interviewRow = {
    application_id: app.id,
    school_id: pref.school_id,
    student_id: app.student_id,
    scheduled_at: body.scheduled_at,
    duration_minutes: body.duration_minutes ?? 30,
    location: body.location ?? null,
    interviewer_id: body.interviewer_id ?? null,
    status: "scheduled",
  };

  const { data: existing } = await admin
    .from("interviews")
    .select("id")
    .eq("application_id", body.application_id)
    .maybeSingle();

  let interviewId: string;
  if (existing) {
    await admin.from("interviews").update({ ...interviewRow, status: "rescheduled" }).eq("id", existing.id);
    interviewId = existing.id;
  } else {
    const { data: inserted, error: insErr } = await admin
      .from("interviews")
      .insert(interviewRow)
      .select("id")
      .single<{ id: string }>();
    if (insErr) return jsonError(insErr.message);
    interviewId = inserted.id;
  }

  // 5. Notify student
  const { data: studentProfile } = await admin
    .from("students")
    .select("profile_id")
    .eq("id", app.student_id)
    .single();

  if (studentProfile?.profile_id) {
    await admin.from("notifications").insert({
      user_id: studentProfile.profile_id,
      notification_type: "interview_update",
      title: existing ? "Your interview has been rescheduled" : "Interview scheduled",
      message: `Your interview is scheduled for ${new Date(body.scheduled_at).toLocaleString()}${body.location ? ` at ${body.location}` : ""}.`,
      channel: "in_app",
    });
    try {
      const { data: profile } = await admin.from("profiles").select("phone_number, full_name").eq("id", studentProfile.profile_id).single();
      const phone = profile?.phone_number;
      const name = profile?.full_name ?? "Student";
      const message = `${name}, your interview is scheduled for ${new Date(body.scheduled_at).toLocaleString()}${body.location ? ` at ${body.location}` : ""}.`;
      if (phone) {
        const { data: smsRow } = await admin.from("sms_logs").insert({ student_id: studentProfile.profile_id, phone_number: phone, message, date: new Date().toISOString(), status: "Pending" }).select("id").single();
        const res = await sendMtnSms(phone, message);
        if (res.ok) {
          if (smsRow?.id) await admin.from("sms_logs").update({ status: "Sent", provider_id: res.providerId ?? null }).eq("id", smsRow.id);
        } else {
          if (smsRow?.id) await admin.from("sms_logs").update({ status: "Failed", failure_reason: res.error ?? null }).eq("id", smsRow.id);
        }
      }
    } catch (e) { console.error("Interview SMS failed", e); }
  }

  // 6. Audit log
  await admin.from("audit_logs").insert({
    actor_user_id: userId,
    school_id: pref.school_id,
    action: existing ? "interview_rescheduled" : "interview_scheduled",
    entity_type: "interview",
    entity_id: interviewId,
    metadata: { application_id: body.application_id, scheduled_at: body.scheduled_at },
  });

  // Invalidate caches
  try {
    if (studentProfile?.profile_id) await invalidate(`student:${studentProfile.profile_id}:applications`);
    await invalidate(`school:${pref.school_id}:applications`);
    await invalidate(`gov:dashboard:stats`);
  } catch (e) { console.warn("Cache invalidate failed", e); }

  return jsonOk({ ok: true, interview_id: interviewId });
});
