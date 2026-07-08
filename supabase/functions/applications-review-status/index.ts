import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { handleCors } from "../_shared/cors.ts";
import { makeAdminClient, requireAuth, jsonError, jsonOk } from "../_shared/auth.ts";
import { sendMtnSms } from "../_shared/mtn_sms.ts";
import { invalidate } from "../_shared/cache.ts";

// ─── Request types ────────────────────────────────────────────────────────────

type NonAcceptRequest = {
  preference_id: string;                        // REQUIRED — always
  application_id: string;                       // REQUIRED — always
  new_status: "under_review" | "rejected" | "waitlisted";
  rejection_reason?: string;
  notes?: string;
};

type AcceptRequest = {
  preference_id: string;                        // REQUIRED — the ONE preference being accepted
  application_id: string;
  new_status: "accepted";
  notes?: string;
};

type ReviewRequest = NonAcceptRequest | AcceptRequest;

// ─── Application-level status machine ────────────────────────────────────────
//
// Rule: application.status always reflects the "best" outcome across preferences.
//   any accepted  → "accepted"
//   any waitlisted (none accepted) → "waitlisted"
//   all rejected  → "rejected"
//   otherwise     → "under_review"

const APP_TRANSITIONS: Record<string, string[]> = {
  draft:        ["under_review"],
  submitted:    ["under_review"],
  under_review: ["accepted", "rejected", "waitlisted"],
  waitlisted:   ["accepted", "rejected", "under_review"],
  accepted:     [],          // terminal
  rejected:     [],          // terminal
  withdrawn:    [],          // terminal
};

// ─── Preference-level transition rules ───────────────────────────────────────
//
// Rule B:
//   pending     → under_review | rejected | waitlisted | accepted
//   under_review→ rejected | waitlisted | accepted
//   waitlisted  → accepted | rejected
//   offered     → accepted | rejected
//   accepted    → (locked — terminal)
//   rejected    → (locked — terminal)
//   withdrawn   → (locked — terminal)

const PREF_TRANSITIONS: Record<string, string[]> = {
  pending:      ["under_review", "rejected", "waitlisted", "accepted"],
  under_review: ["rejected", "waitlisted", "accepted"],
  waitlisted:   ["accepted", "rejected"],
  offered:      ["accepted", "rejected"],
  accepted:     [],
  rejected:     [],
  withdrawn:    [],
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function deriveAppStatus(outcomes: string[]): string {
  if (outcomes.some((o) => o === "accepted"))   return "accepted";
  if (outcomes.some((o) => o === "waitlisted")) return "waitlisted";
  if (outcomes.every((o) => o === "rejected" || o === "withdrawn")) return "rejected";
  return "under_review";
}

// ─── Handler ──────────────────────────────────────────────────────────────────

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  const admin = makeAdminClient();
  const auth  = await requireAuth(req, admin);
  if (auth instanceof Response) return auth;
  const { userId } = auth;

  // ── Parse + validate request body ──────────────────────────────────────────
  let body: ReviewRequest;
  try {
    body = await req.json() as ReviewRequest;
  } catch {
    return jsonError("Invalid JSON body");
  }

  if (!body.preference_id)  return jsonError("preference_id is required");
  if (!body.application_id) return jsonError("application_id is required");
  if (!body.new_status)     return jsonError("new_status is required");

  const now = new Date().toISOString();

  // ── Step 1: Load the target preference — derive school_id from it ──────────
  // No limit(1) anywhere. preference_id is a PK — exactly one row.
  const { data: targetPref, error: prefLoadErr } = await admin
    .from("application_preferences")
    .select("id, application_id, school_id, preference_rank, outcome")
    .eq("id", body.preference_id)
    .eq("application_id", body.application_id)   // extra guard: ensure ownership
    .single();                                    // PK lookup — single() is correct here

  if (prefLoadErr || !targetPref) {
    return jsonError("Preference not found or does not belong to this application", 404);
  }

  const schoolId = targetPref.school_id;         // authoritative — from preference row

  // ── Step 2: Validate preference transition (Rule B) ───────────────────────
  const prefAllowed = PREF_TRANSITIONS[targetPref.outcome] ?? [];
  if (!prefAllowed.includes(body.new_status)) {
    return jsonError(
      `Invalid preference transition: '${targetPref.outcome}' → '${body.new_status}'`,
    );
  }

  // ── Step 3: Authorisation — scoped to the resolved school_id ──────────────
  const { data: callerProfile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  const isGovAdmin = callerProfile?.role === "gov_admin" ||
                     callerProfile?.role === "system_admin";

  const { data: schoolAdminCheck } = await admin
    .rpc("is_school_admin", { p_school_id: schoolId });
  const isSchoolAdmin = schoolAdminCheck === true;

  if (!isGovAdmin && !isSchoolAdmin) {
    return jsonError(
      "Not authorized: you must be a school_admin for this school or a gov_admin",
      403,
    );
  }

  // ── Step 4: Load the current application ──────────────────────────────────
  const { data: app, error: appErr } = await admin
    .from("applications")
    .select("id, status, student_id")
    .eq("id", body.application_id)
    .single();

  if (appErr || !app) return jsonError("Application not found", 404);

  // Validate application-level transition
  const appAllowed = APP_TRANSITIONS[app.status] ?? [];
  const targetAppStatus = body.new_status === "under_review"
    ? "under_review"
    : body.new_status;                           // will be recalculated after writes

  if (
    body.new_status !== "under_review" &&
    !appAllowed.includes(targetAppStatus) &&
    app.status !== "under_review"                // already in review = always OK
  ) {
    return jsonError(
      `Invalid application transition: '${app.status}' → '${targetAppStatus}'`,
    );
  }

  // ── Step 5: Atomic writes ──────────────────────────────────────────────────
  // Supabase JS doesn't expose BEGIN/COMMIT directly, so we:
  //   a) do all preference updates first
  //   b) re-read all outcomes
  //   c) derive + write application status
  //   d) write notification + audit log
  // Each step checks for errors and returns early on failure,
  // keeping the state machine consistent.

  if (body.new_status === "accepted") {
    // ── ACCEPT path: Rule B atomic block ────────────────────────────────────
    // a) Accept the target preference
    const { error: acceptErr } = await admin
      .from("application_preferences")
      .update({ outcome: "accepted", decided_at: now })
      .eq("id", body.preference_id);
    if (acceptErr) return jsonError(`Failed to accept preference: ${acceptErr.message}`);

    // b) Reject all OTHER non-terminal preferences for this application
    //    "non-terminal" = not already accepted/rejected/withdrawn
    const { error: rejectOthersErr } = await admin
      .from("application_preferences")
      .update({ outcome: "rejected", decided_at: now })
      .eq("application_id", body.application_id)
      .neq("id", body.preference_id)
      .in("outcome", ["pending", "under_review", "waitlisted", "offered"]);

    if (rejectOthersErr) {
      return jsonError(`Failed to reject sibling preferences: ${rejectOthersErr.message}`);
    }

  } else {
    // ── NON-ACCEPT path: update only the target preference ───────────────────
    const prefUpdate: Record<string, unknown> = {
      outcome: body.new_status,
      decided_at: now,
    };

    const { error: prefUpdateErr } = await admin
      .from("application_preferences")
      .update(prefUpdate)
      .eq("id", body.preference_id);

    if (prefUpdateErr) {
      return jsonError(`Failed to update preference: ${prefUpdateErr.message}`);
    }
  }

  // ── Step 6: Re-read ALL preferences to derive application status ───────────
  // No limit() — we need every preference to derive the correct application state.
  const { data: allPrefs, error: allPrefsErr } = await admin
    .from("application_preferences")
    .select("outcome")
    .eq("application_id", body.application_id);

  if (allPrefsErr || !allPrefs) {
    return jsonError(`Failed to read preferences for status derivation: ${allPrefsErr?.message}`);
  }

  const derivedAppStatus = deriveAppStatus(allPrefs.map((p) => p.outcome));

  // ── Step 7: Update application row ────────────────────────────────────────
  const appUpdate: Record<string, unknown> = {
    status: derivedAppStatus,
    reviewed_by_user_id: userId,
    reviewed_at: now,
  };
  if ("rejection_reason" in body && body.rejection_reason) {
    appUpdate.rejection_reason = body.rejection_reason;
  }
  if (body.notes) {
    appUpdate.notes = body.notes;
  }

  const { error: appUpdateErr } = await admin
    .from("applications")
    .update(appUpdate)
    .eq("id", body.application_id);

  if (appUpdateErr) {
    return jsonError(`Failed to update application: ${appUpdateErr.message}`);
  }

  // ── Step 8: Load student profile_id for notification ──────────────────────
  const { data: student } = await admin
    .from("students")
    .select("profile_id")
    .eq("id", app.student_id)
    .single();

  // ── Step 9: Notification ──────────────────────────────────────────────────
  const NOTIF_TITLES: Record<string, string> = {
    under_review: "Your application is under review",
    accepted:     "🎉 Congratulations — your application was accepted!",
    rejected:     "Application outcome",
    waitlisted:   "You have been placed on the waitlist",
  };

  const NOTIF_MESSAGES: Record<string, string> = {
    under_review: "A school admin is reviewing your application.",
    accepted:     "You have been offered a place. Log in to accept or view details.",
    rejected:
      ("rejection_reason" in body && body.rejection_reason)
        ? body.rejection_reason
        : "Unfortunately your application was not successful at this school.",
    waitlisted:   "You are on the waitlist. You will be notified if a place becomes available.",
  };

  if (student?.profile_id) {
    const { error: notifErr } = await admin.from("notifications").insert({
      user_id:           student.profile_id,
      notification_type: "application_update",
      title:             NOTIF_TITLES[body.new_status] ?? "Application status updated",
      message:           NOTIF_MESSAGES[body.new_status] ?? `Status: ${body.new_status}`,
      channel:           "in_app",
      status:            "sent",
      sent_at:           now,
    });
    // Non-fatal — log but don't fail the request
    if (notifErr) console.error("Notification insert failed:", notifErr.message);
    // Also attempt SMS notification and insert sms_log
    try {
      const { data: profile } = await admin.from("profiles").select("phone_number, full_name").eq("id", student.profile_id).single();
      const phone = profile?.phone_number;
      const studentName = profile?.full_name ?? "Student";
      const message = `${studentName}, ${NOTIF_MESSAGES[body.new_status] ?? "Your application status changed."}`;
      if (phone) {
        const { error: smsInsertErr, data: smsInsertData } = await admin.from("sms_logs").insert({
          student_id: student.profile_id,
          phone_number: phone,
          message,
          date: now,
          status: "Pending",
        }).select("id").single();
        const smsId = smsInsertData?.id ?? null;
        const res = await sendMtnSms(phone, message);
        if (res.ok) {
          if (smsId) await admin.from("sms_logs").update({ status: "Sent", provider_id: res.providerId ?? null }).eq("id", smsId);
        } else {
          if (smsId) await admin.from("sms_logs").update({ status: "Failed", failure_reason: res.error ?? "unknown" }).eq("id", smsId);
        }
      }
    } catch (e) { console.error("SMS notify failed", e); }
  }

  // ── Step 10: Audit log ────────────────────────────────────────────────────
  const { error: auditErr } = await admin.from("audit_logs").insert({
    actor_user_id: userId,
    school_id:     schoolId,                     // from resolved preference, not inferred
    action:        "application_review_status",
    entity_type:   "application",
    entity_id:     app.id,
    metadata: {
      preference_id:         body.preference_id,
      preference_from:       targetPref.outcome,
      preference_to:         body.new_status,
      application_from:      app.status,
      application_to:        derivedAppStatus,
      school_id:             schoolId,
      ...("rejection_reason" in body && body.rejection_reason
        ? { rejection_reason: body.rejection_reason }
        : {}),
    },
  });
  if (auditErr) console.error("Audit log insert failed:", auditErr.message);

  // Invalidate caches affected by this application change
  try {
    if (student?.profile_id) await invalidate(`student:${student.profile_id}:applications`);
    if (schoolId) await invalidate(`school:${schoolId}:applications`);
    await invalidate(`gov:dashboard:stats`);
    await invalidate(`application:${app.id}`);
  } catch (e) { console.warn("Cache invalidation failed", e); }

  return jsonOk({
    ok:                 true,
    preference_outcome: body.new_status,
    application_status: derivedAppStatus,
  });
});
