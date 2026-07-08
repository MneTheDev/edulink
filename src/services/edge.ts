import { supabase } from "@/lib/supabase";

export async function invokeEdgeFn<TReq, TRes>(
  fnName: string,
  body: TReq,
): Promise<TRes> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Not authenticated");

  const { data, error } = await supabase.functions.invoke<TRes>(fnName, {
    body,
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  if (error) throw error;
  if (!data) throw new Error(`Edge function '${fnName}' returned no data`);
  return data;
}
