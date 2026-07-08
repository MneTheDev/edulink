import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell, type NavItem } from "@/components/Sidebar";
import { useAuth } from "@/lib/auth";
import { SCHOOLS } from "@/lib/mock-data";
import { loadSchoolApplicants, updateApplicantStatus, type SchoolApplicant } from "@/lib/school-admin";
import { LayoutDashboard } from "lucide-react";

export const Route = createFileRoute("/school-admin/interview")({
  component: InterviewPage,
});

const NAV: NavItem[] = [
  { label: "Dashboard", to: "/school-admin", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Interview Applications", to: "/school-admin/interview", icon: <LayoutDashboard className="h-4 w-4" /> },
];

export default function InterviewPage() {
  const { user } = useAuth();
  const [schoolId] = useState(SCHOOLS[0].id);
  const [items, setItems] = useState<SchoolApplicant[]>([]);

  useEffect(() => {
    if (!user) return;
    const s = SCHOOLS.find((x) => x.id === schoolId)!;
    if (!s.interviewEnabled) {
      setItems([]);
      return;
    }
    const all = loadSchoolApplicants(schoolId) as SchoolApplicant[];
    setItems(all.filter((a) => a.applicationType === "Interview"));
  }, [user, schoolId]);

  const doAction = (id: string, status: SchoolApplicant["status"]) => {
    updateApplicantStatus(schoolId, id, status);
    const refreshed = (loadSchoolApplicants(schoolId) as SchoolApplicant[]).filter((a) => a.applicationType === "Interview");
    setItems(refreshed);
  };

  return (
    <DashboardShell title="EduLink" subtitle="School Admin" items={NAV}>
      <div className="mx-auto max-w-6xl space-y-6">
        <h1 className="text-2xl font-bold">Interview Applications</h1>
        {(!SCHOOLS.find((x) => x.id === schoolId)?.interviewEnabled) ? (
          <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Interview applications are disabled for this school.</div>
        ) : (
          <div className="rounded-xl border bg-card p-4">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-2">Student</th>
                <th className="px-4 py-2">Primary</th>
                <th className="px-4 py-2">Midterm</th>
                <th className="px-4 py-2">Interview Status</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((it) => (
                <tr key={it.id}>
                  <td className="px-4 py-3 font-medium">{it.studentName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{it.primarySchool}</td>
                  <td className="px-4 py-3">{it.midtermMarks ?? it.score}%</td>
                  <td className="px-4 py-3 text-muted-foreground">{it.status}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Link to={`/school-admin/app/${it.id}`} className="rounded-md bg-primary/10 px-3 py-1 text-xs text-primary">View</Link>
                      <button onClick={() => doAction(it.id, "Accepted")} className="rounded-md bg-success/10 px-3 py-1 text-xs text-success">Accept</button>
                      <button onClick={() => doAction(it.id, "Rejected")} className="rounded-md bg-destructive/10 px-3 py-1 text-xs text-destructive">Reject</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
