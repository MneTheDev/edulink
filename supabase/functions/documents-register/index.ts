import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { handleCors } from "../_shared/cors.ts";
import { makeAdminClient, requireAuth, jsonError, jsonOk } from "../_shared/auth.ts";

type DocRegisterRequest = {
  application_id: string;
  document_type: "transcript" | "identity_proof" | "birth_certificate" | "recommendation" | "other";
  file_path: string;       // storage.objects name
  file_name?: string;
  file_size_bytes?: number | null;
  mime_type?: string;
};

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  const admin = makeAdminClient();
  const auth = await requireAuth(req, admin);
  if (auth instanceof Response) return auth;
  const { userId } = auth;

  const body = (await req.json()) as DocRegisterRequest;
  if (!body.application_id) return jsonError("application_id is required");
  if (!body.document_type)  return jsonError("document_type is required");
  if (!body.file_path)      return jsonError("file_path is required");

  // 1. Load application
  const { data: app, error: appErr } = await admin
    .from("applications")
    .select("id, student_id, created_by_user_id")
    .eq("id", body.application_id)
    .single();
  if (appErr || !app) return jsonError("Application not found", 404);

  // 2. Verify caller owns the application or is the student
  const { data: studentMatch } = await admin
    .from("students")
    .select("id")
    .eq("id", app.student_id)
    .eq("profile_id", userId)
    .maybeSingle();

  const isOwner = app.created_by_user_id === userId || studentMatch != null;
  if (!isOwner) return jsonError("Not authorized to upload for this application", 403);

  // 3. Get school_id from preferences
  const { data: pref } = await admin
    .from("application_preferences")
    .select("school_id")
    .eq("application_id", body.application_id)
    .order("preference_rank", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!pref) return jsonError("No school preferences found on this application");

  // 4. Upsert document (one per type per application)
  const docRow = {
    application_id: app.id,
    student_id: app.student_id,
    school_id: pref.school_id,
    document_type: body.document_type,
    file_path: body.file_path,
    file_name: body.file_name ?? null,
    file_size_bytes: body.file_size_bytes ?? null,
    mime_type: body.mime_type ?? null,
    uploaded_by_user_id: userId,
    status: "uploaded",
  };

  const { data: existing } = await admin
    .from("documents")
    .select("id")
    .eq("application_id", body.application_id)
    .eq("document_type", body.document_type)
    .maybeSingle();

  let docId: string;
  if (existing) {
    await admin.from("documents").update(docRow).eq("id", existing.id);
    docId = existing.id;
  } else {
    const { data: inserted, error: insErr } = await admin
      .from("documents")
      .insert(docRow)
      .select("id")
      .single<{ id: string }>();
    if (insErr) return jsonError(insErr.message);
    docId = inserted.id;
  }

  // 5. Audit log
  await admin.from("audit_logs").insert({
    actor_user_id: userId,
    school_id: pref.school_id,
    action: existing ? "document_updated" : "document_registered",
    entity_type: "document",
    entity_id: docId,
    metadata: {
      application_id: body.application_id,
      document_type: body.document_type,
      file_path: body.file_path,
    },
  });

  return jsonOk({ ok: true, document_id: docId });
});
