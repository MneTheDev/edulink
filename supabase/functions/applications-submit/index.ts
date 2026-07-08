import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { handleCors, corsHeaders } from "../_shared/cors.ts";
import { makeAdminClient, requireAuth, jsonError, jsonOk } from "../_shared/auth.ts";
import { sendMtnSms } from "../_shared/mtn_sms.ts";
import { invalidate } from "../_shared/cache.ts";

type SubmitRequest = {
  school_ids: string[];          // ordered list — index 0 = first preference
  academic_year_id?: string;     // optional: defaults to active year
};

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  const admin = makeAdminClient();
  const auth = await requireAuth(req, admin);
  if (auth instanceof Response) return auth;
  const { userId } = auth;

  const body = (await req.json()) as SubmitRequest;
  if (!body.school_ids?.length) return jsonError("school_ids must be a non-empty array");
  if (body.school_ids.length > 5) return jsonError("Maximum 5 school preferences allowed");

  // 1. Find student row for caller
  const { data: student, error: studentErr } = await admin
    .from("students")
    .select("id")
    .eq("profile_id", userId)
    .maybeSingle();
  if (studentErr) return jsonError(studentErr.message);
  if (!student) return jsonError("Student profile not found. Complete onboarding first.", 404);

  // 2. Resolve academic year
  let yearId = body.academic_year_id ?? null;
  if (!yearId) {
    const { data: ay } = await admin
      .from("academic_years")
      .select("id")
      .eq("is_active", true)
      .single();
    if (!ay) return jsonError("No active academic year found", 404);
    yearId = ay.id;
  }

  // 3. Check application window is open
  const { data: ay } = await admin
    .from("academic_years")
    .select("application_open, application_close")
    .eq("id", yearId)
    .single();
  if (ay) {
    const now = new Date();
    if (now < new Date(ay.application_open)) return jsonError("Application window not yet open");
    if (now > new Date(ay.application_close)) return jsonError("Application window has closed");
  }

  // 4. Create application (draft first, then submit)
  const { data: existing } = await admin
    .from("applications")
    .select("id, status")
    .eq("student_id", student.id)
    .eq("academic_year_id", yearId)
    .maybeSingle();

  let applicationId: string;

  if (existing) {
    if (existing.status !== "draft") {
      return jsonError(`Application already exists with status: ${existing.status}`, 409);
    }
    applicationId = existing.id;
    // Update to submitted
    const { error: upErr } = await admin
      .from("applications")
      .update({ status: "submitted", submitted_at: new Date().toISOString() })
      .eq("id", applicationId);
    if (upErr) return jsonError(upErr.message);
  } else {
    const { data: app, error: appErr } = await admin
      .from("applications")
      .insert({
        student_id: student.id,
        academic_year_id: yearId,
        status: "submitted",
        submitted_at: new Date().toISOString(),
        created_by_user_id: userId,
      })
      .select("id")
      .single<{ id: string }>();
    if (appErr) return jsonError(appErr.message);
    applicationId = app.id;
  }

  // 5. Upsert preferences (delete old, insert ranked list)
  await admin.from("application_preferences").delete().eq("application_id", applicationId);

  const prefs = body.school_ids.map((schoolId, i) => ({
    application_id: applicationId,
    school_id: schoolId,
    preference_rank: i + 1,
    outcome: "pending",
  }));
  const { error: prefErr } = await admin.from("application_preferences").insert(prefs);
  if (prefErr) return jsonError(prefErr.message);

  // 6. Audit log
  await admin.from("audit_logs").insert({
    actor_user_id: userId,
    action: "application_submitted",
    entity_type: "application",
    entity_id: applicationId,
    metadata: { school_ids: body.school_ids, academic_year_id: yearId },
  });

  // Invalidate caches
  try { await invalidate(`student:${student.id}:applications`); await invalidate(`gov:dashboard:stats`); } catch {}

  // Attempt SMS notification to student's profile phone
  try {
    const { data: profile } = await admin.from("profiles").select("phone_number, full_name").eq("id", userId).single();
    const phone = profile?.phone_number;
    const name = profile?.full_name ?? "Student";
    const msg = `${name}, your application has been submitted successfully.`;
    if (phone) {
      await admin.from("sms_logs").insert({ student_id: userId, phone_number: phone, message: msg, date: new Date().toISOString(), status: "Pending" });
      const res = await sendMtnSms(phone, msg);
      // Update latest sms log row for this student/date
      if (res.ok) {
        await admin.from("sms_logs").update({ status: "Sent" }).eq("student_id", userId).order("date", { ascending: false }).limit(1);
      } else {
        await admin.from("sms_logs").update({ status: "Failed", failure_reason: res.error ?? null }).eq("student_id", userId).order("date", { ascending: false }).limit(1);
      }
    }
  } catch (e) { console.error("submission SMS failed", e); }

  return jsonOk({ ok: true, application_id: applicationId, status: "submitted" });
});
