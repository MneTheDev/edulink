import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { handleCors } from "../_shared/cors.ts";
import { makeAdminClient, requireAuth, jsonError, jsonOk } from "../_shared/auth.ts";
import { sendMtnSms } from "../_shared/mtn_sms.ts";

type SendRequest = {
  user_id: string;
  notification_type: "application_update" | "interview_update" | "document_request" | "offer_issued" | "deadline_reminder" | "system";
  title: string;
  message?: string;
  channel?: "in_app" | "sms" | "email";
};

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  const admin = makeAdminClient();
  const auth = await requireAuth(req, admin);
  if (auth instanceof Response) return auth;
  const { userId } = auth;

  // Only school_admin, gov_admin, system_admin can send notifications
  const { data: profile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();
  const allowed = ["school_admin", "gov_admin", "system_admin"];
  if (!profile || !allowed.includes(profile.role)) {
    return jsonError("Not authorized: admin role required", 403);
  }

  const body = (await req.json()) as SendRequest;
  if (!body.user_id)           return jsonError("user_id is required");
  if (!body.notification_type) return jsonError("notification_type is required");
  if (!body.title)             return jsonError("title is required");

  const { error: insErr } = await admin.from("notifications").insert({
    user_id: body.user_id,
    notification_type: body.notification_type,
    title: body.title,
    message: body.message ?? null,
    channel: body.channel ?? "in_app",
    status: "sent",
    sent_at: new Date().toISOString(),
  });
  if (insErr) return jsonError(insErr.message);

  await admin.from("audit_logs").insert({
    actor_user_id: userId,
    action: "notification_send",
    entity_type: "notification",
    metadata: { target_user_id: body.user_id, notification_type: body.notification_type },
  });

  // If SMS channel requested, attempt to send via MTN helper and record sms_logs
  if (body.channel === "sms") {
    // fetch recipient phone
    const { data: profile } = await admin.from("profiles").select("id, phone_number, full_name").eq("id", body.user_id).single();
    const phone = profile?.phone_number ?? null;
    const studentRef = profile?.id ?? null;
    const message = body.message ?? body.title;
    const createdAt = new Date().toISOString();

    const { error: insertErr, data: insertData } = await admin.from("sms_logs").insert({
      student_id: studentRef,
      phone_number: phone,
      message,
      date: createdAt,
      status: "Pending",
    }).select("id").single();

    const smsRowId = insertData?.id ?? null;

    if (phone) {
      const result = await sendMtnSms(phone, message);
      if (result.ok) {
        await admin.from("sms_logs").update({ status: "Sent", provider_id: result.providerId ?? null }).eq("id", smsRowId);
      } else {
        await admin.from("sms_logs").update({ status: "Failed", failure_reason: result.error ?? "unknown" }).eq("id", smsRowId);
      }
    } else {
      if (smsRowId) await admin.from("sms_logs").update({ status: "Failed", failure_reason: "no phone number" }).eq("id", smsRowId);
    }
  }

  return jsonOk({ ok: true });
});
