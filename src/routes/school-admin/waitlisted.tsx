import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/Sidebar";
import { useAuth } from "@/lib/auth";
import { getAllApplicants, type SchoolApplicant } from "@/lib/school-admin";

export const Route = createFileRoute("/school-admin/waitlisted")({ component: WaitlistedPage });

export default function WaitlistedPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<SchoolApplicant[]>([]);
  const [schoolId] = useState(SCHOOLS[0].id);

  useEffect(() => {
    if (!user) return;
    const s = SCHOOLS.find((x) => x.id === schoolId)!;
    const all = getAllApplicants().filter((a) => a.schoolId === schoolId);
    const visible = s.interviewEnabled ? all.filter((a) => a.status === "Waitlisted") : all.filter((a) => a.status === "Waitlisted" && a.applicationType === "FinalYear");
    setItems(visible);
  }, [user]);

  return (
    <DashboardShell title="EduLink" subtitle="School Admin" items={[]}>
      <div className="mx-auto max-w-6xl space-y-6">
        <h1 className="text-2xl font-bold">Waitlisted Applicants</h1>
        <div className="rounded-xl border bg-card p-4">
          <ul className="divide-y">
            {items.map((it) => (
              <li key={it.id} className="px-4 py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">{it.studentName}</div>
                    <div className="text-xs text-muted-foreground">{it.primarySchool} · {it.applicationType}</div>
                  </div>
                  <div className="text-sm text-muted-foreground">{new Date(it.submittedAt).toLocaleDateString()}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </DashboardShell>
  );
}
