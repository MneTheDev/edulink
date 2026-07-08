import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/Sidebar";
import { useAuth } from "@/lib/auth";
import { getSmsLog } from "@/lib/notifications";

export const Route = createFileRoute("/gov-admin/sms-log")({ component: SmsLogPage });

export default function SmsLogPage() {
  const { user } = useAuth();
  const [log, setLog] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    setLog(getSmsLog().slice().reverse());
  }, [user]);

  if (!user) return null;

  return (
    <DashboardShell title="EduLink" subtitle="Government Portal" items={[]}>
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-bold">SMS Log</h1>
        <p className="text-sm text-muted-foreground">Recent SMS notifications queued by the system (dev only).</p>
        <div className="mt-4 rounded-xl border bg-card p-4">
          {log.length === 0 ? (
            <div className="text-sm text-muted-foreground">No SMS sent yet.</div>
          ) : (
            <ul className="divide-y">
              {log.map((l, i) => (
                <li key={i} className="py-3">
                  <div className="text-sm font-medium">To: {l.phone}</div>
                  <div className="text-xs text-muted-foreground">{new Date(l.at).toLocaleString()}</div>
                  <div className="mt-1 text-sm">{l.message}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
