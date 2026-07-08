import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { handleCors } from "../_shared/cors.ts";
import { makeAdminClient, requireAuth, jsonError, jsonOk } from "../_shared/auth.ts";
import { sendMtnSms } from "../_shared/mtn_sms.ts";

type Body = { application_id: string; message?: string };

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  const admin = makeAdminClient();
  const auth = await requireAuth(req, admin);
  if (auth instanceof Response) return auth;
  const { userId } = auth;

  const body = await req.json() as Body;
  if (!body?.application_id) return jsonError("application_id is required");

  // Load first preference to get school
  const { data: pref } = await admin.from("application_preferences").select("school_id").eq("application_id", body.application_id).order("preference_rank", { ascending: true }).limit(1).maybeSingle();
  if (!pref) return jsonError("No preference found for application", 404);

  // Check caller is school_admin for that school
  const isAdmin = await admin.rpc("is_school_admin", { p_school_id: pref.school_id }).then((r) => r.data === true);
  if (!isAdmin) return jsonError("Not authorized: school_admin required", 403);

  // Load application -> student -> profile
  const { data: app } = await admin.from("applications").select("id, student_id").eq("id", body.application_id).single();
  if (!app) return jsonError("Application not found", 404);
  const { data: student } = await admin.from("students").select("profile_id").eq("id", app.student_id).single();
  if (!student?.profile_id) return jsonError("Student profile not linked", 404);
  const { data: profile } = await admin.from("profiles").select("phone_number, full_name").eq("id", student.profile_id).single();
  const phone = profile?.phone_number;
  if (!phone) return jsonError("No phone for student", 400);

  const message = body.message ?? `Hello ${profile.full_name}, there's an update on your application. Please log into EduLink.`;

  const { data: insert } = await admin.from("sms_logs").insert({ student_id: student.profile_id, phone_number: phone, message, date: new Date().toISOString(), status: "Pending" }).select("id").single();
  const smsId = insert?.id ?? null;

  const res = await sendMtnSms(phone, message);
  if (res.ok) {
    if (smsId) await admin.from("sms_logs").update({ status: "Sent", provider_id: res.providerId ?? null }).eq("id", smsId);
    return jsonOk({ ok: true });
  }
  if (smsId) await admin.from("sms_logs").update({ status: "Failed", failure_reason: res.error ?? null }).eq("id", smsId);
  return jsonError(`SMS failed: ${res.error ?? "unknown"}`, 500);
});
