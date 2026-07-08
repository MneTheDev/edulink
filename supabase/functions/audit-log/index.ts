import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { handleCors } from "../_shared/cors.ts";
import { makeAdminClient, requireAuth, jsonError, jsonOk } from "../_shared/auth.ts";

type AuditLogRequest = {
  action: string;
  entity_type?: string | null;
  entity_id?: string | null;
  school_id?: string | null;
  before_data?: Record<string, unknown> | null;
  after_data?: Record<string, unknown> | null;
  metadata?: Record<string, unknown>;
};

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  const admin = makeAdminClient();
  const auth = await requireAuth(req, admin);
  if (auth instanceof Response) return auth;
  const { userId } = auth;

  const body = (await req.json()) as AuditLogRequest;
  if (!body.action) return jsonError("action is required");

  const { error: insErr } = await admin.from("audit_logs").insert({
    actor_user_id: userId,
    school_id: body.school_id ?? null,
    action: body.action,
    entity_type: body.entity_type ?? null,
    entity_id: body.entity_id ?? null,
    before_data: body.before_data ?? null,
    after_data: body.after_data ?? null,
    metadata: body.metadata ?? {},
  });
  if (insErr) return jsonError(insErr.message);

  return jsonOk({ ok: true });
});
