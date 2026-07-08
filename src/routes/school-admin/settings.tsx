import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/Sidebar";
import { useAuth } from "@/lib/auth";
import { isSmsEnabled, setSmsEnabled, getSmsLog } from "@/lib/notifications";

export const Route = createFileRoute("/school-admin/settings")({ component: SettingsPage });

export default function SettingsPage() {
  const { user } = useAuth();
  const [smsEnabled, setSmsEnabledState] = useState<boolean>(false);
  const [logCount, setLogCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    setSmsEnabledState(isSmsEnabled());
    setLogCount(getSmsLog().length);
  }, [user]);

  const toggle = (v: boolean) => {
    setSmsEnabled(v);
    setSmsEnabledState(v);
    setLogCount(getSmsLog().length);
  };

  return (
    <DashboardShell title="EduLink" subtitle="School Admin" items={[]}>
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold">School Settings</h1>
        <p className="text-sm text-muted-foreground">Configure school settings, interview options, and SMS integration.</p>
        <div className="mt-4 rounded-xl border bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">SMS Notifications</div>
              <div className="text-sm text-muted-foreground">Enable SMS alerts for application status changes.</div>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={smsEnabled} onChange={(e) => toggle(e.target.checked)} />
                <span className="text-sm">Enabled</span>
              </label>
              <Link to="/gov-admin/sms-log" className="text-sm underline">View SMS log ({logCount})</Link>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
