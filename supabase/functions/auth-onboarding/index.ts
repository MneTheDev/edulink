import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { handleCors, corsHeaders } from "../_shared/cors.ts";
import { makeAdminClient, requireAuth, jsonError, jsonOk } from "../_shared/auth.ts";

type Body = {
  full_name?: string | null;
  phone?: string | null;
  role?: "student" | "parent" | "school_admin" | "gov_admin" | "system_admin";
};

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  const admin = makeAdminClient();
  const auth = await requireAuth(req, admin);
  if (auth instanceof Response) return auth;
  const { userId } = auth;

  const body = (await req.json().catch(() => ({}))) as Body;
  const role = body.role ?? "student";
  const full_name = body.full_name ?? null;
  const phone = body.phone ?? null;

  // 1. Upsert profile
  const { error: profileErr } = await admin
    .from("profiles")
    .upsert({ id: userId, role, full_name, phone }, { onConflict: "id" });
  if (profileErr) return jsonError(profileErr.message);

  // 2. If student role → ensure students row exists
  if (role === "student") {
    const { data: existing } = await admin
      .from("students")
      .select("id")
      .eq("profile_id", userId)
      .maybeSingle();

    if (!existing) {
      const { error: studentErr } = await admin
        .from("students")
        .insert({ profile_id: userId, first_name: null, last_name: null });
      if (studentErr) return jsonError(studentErr.message);
    }
  }

  // 3. If parent role → ensure parents row exists
  if (role === "parent") {
    const { data: existing } = await admin
      .from("parents")
      .select("id")
      .eq("profile_id", userId)
      .maybeSingle();

    if (!existing) {
      const { error: parentErr } = await admin
        .from("parents")
        .insert({ profile_id: userId, full_name });
      if (parentErr) return jsonError(parentErr.message);
    }
  }

  // 4. Audit log
  await admin.from("audit_logs").insert({
    actor_user_id: userId,
    action: "auth_onboarding",
    entity_type: "profile",
    entity_id: userId,
    metadata: { role },
  });

  return jsonOk({ ok: true, user_id: userId, role }, 200);
});
