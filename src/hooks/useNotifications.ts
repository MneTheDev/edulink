import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { loadMyNotifications, markNotificationRead } from "@/services/notifications";
import type { Database } from "@/types/database.types";

type Notification = Database["public"]["Tables"]["notifications"]["Row"];

export function useNotifications(userId: string | null) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await loadMyNotifications();
      setNotifications(data as Notification[]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    refresh();

    // Realtime subscription — new notifications appear instantly
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          setNotifications((prev) => [payload.new as Notification, ...prev]);
        },
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [userId, refresh]);

  const markRead = async (id: string) => {
    await markNotificationRead(id);
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, status: "read", read_at: new Date().toISOString() } : n,
      ),
    );
  };

  const unread = notifications.filter((n) => !n.read_at).length;

  return { notifications, loading, unread, markRead, refresh };
}
