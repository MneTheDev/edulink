import { supabase } from "@/lib/supabase";
import { invokeEdgeFn } from "./edge";
import type { NotificationsSendRequest } from "@/types/edge.types";

export async function sendNotification(req: NotificationsSendRequest): Promise<{ ok: true }> {
  return invokeEdgeFn<NotificationsSendRequest, { ok: true }>("notifications-send", req);
}

export async function loadMyNotifications() {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return data ?? [];
}

export async function markNotificationRead(id: string) {
  const { error } = await supabase
    .from("notifications")
    .update({ status: "read", read_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function unreadCount(): Promise<number> {
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  if (error) throw error;
  return count ?? 0;
}
