import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell, type NavItem } from "@/components/Sidebar";
import { useAuth } from "@/lib/auth";
import { SCHOOLS } from "@/lib/mock-data";
import { loadSchoolApplicants, updateApplicantStatus, type SchoolApplicant } from "@/lib/school-admin";
import { FileCheck2, LayoutDashboard } from "lucide-react";

export const Route = createFileRoute("/school-admin/final-year")({
  component: FinalYearPage,
});

const NAV: NavItem[] = [
  { label: "Dashboard", to: "/school-admin", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Final Year Applications", to: "/school-admin/final-year", icon: <FileCheck2 className="h-4 w-4" /> },
];

export default function FinalYearPage() {
  const { user } = useAuth();
  const [schoolId] = useState(SCHOOLS[0].id);
  const [items, setItems] = useState<SchoolApplicant[]>([]);

  useEffect(() => {
    if (!user) return;
    const s = SCHOOLS.find((x) => x.id === schoolId)!;
    const all = loadSchoolApplicants(schoolId) as SchoolApplicant[];
    // Final year always shows FinalYear applications; interview flag doesn't change this
    setItems(all.filter((a) => a.applicationType === "FinalYear"));
  }, [user, schoolId]);

  const doAction = (id: string, status: SchoolApplicant["status"]) => {
    updateApplicantStatus(schoolId, id, status);
    const refreshed = (loadSchoolApplicants(schoolId) as SchoolApplicant[]).filter((a) => a.applicationType === "FinalYear");
    setItems(refreshed);
    // TODO: trigger notifications
  };

  return (
    <DashboardShell title="EduLink" subtitle="School Admin" items={NAV}>
      <div className="mx-auto max-w-6xl space-y-6">
        <h1 className="text-2xl font-bold">Final Year Applications</h1>
        <div className="rounded-xl border bg-card p-4">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-2">Student</th>
                <th className="px-4 py-2">Primary</th>
                <th className="px-4 py-2">Marks</th>
                <th className="px-4 py-2">Submitted</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((it) => (
                <tr key={it.id}>
                  <td className="px-4 py-3 font-medium">{it.studentName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{it.primarySchool}</td>
                  <td className="px-4 py-3">{it.score}%</td>
                  <td className="px-4 py-3 text-muted-foreground">{new Date(it.submittedAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-muted-foreground">{it.status}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Link to={`/school-admin/app/${it.id}`} className="rounded-md bg-primary/10 px-3 py-1 text-xs text-primary">View</Link>
                      <button onClick={() => doAction(it.id, "Accepted")} className="rounded-md bg-success/10 px-3 py-1 text-xs text-success">Accept</button>
                      <button onClick={() => doAction(it.id, "Waitlisted")} className="rounded-md bg-accent/10 px-3 py-1 text-xs text-accent">Waitlist</button>
                      <button onClick={() => doAction(it.id, "Rejected")} className="rounded-md bg-destructive/10 px-3 py-1 text-xs text-destructive">Reject</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
