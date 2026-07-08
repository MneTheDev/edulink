import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell, type NavItem } from "@/components/Sidebar";
import { useAuth } from "@/lib/auth";
import { loadSchoolApplicants, type SchoolApplicant, getAllApplicants } from "@/lib/school-admin";
import { LayoutDashboard } from "lucide-react";

export const Route = createFileRoute("/school-admin/accepted")({ component: AcceptedPage });

const NAV: NavItem[] = [
  { label: "Dashboard", to: "/school-admin", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Accepted Students", to: "/school-admin/accepted", icon: <LayoutDashboard className="h-4 w-4" /> },
];

export default function AcceptedPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<SchoolApplicant[]>([]);
  const [schoolId] = useState(SCHOOLS[0].id);

  useEffect(() => {
    if (!user) return;
    const s = SCHOOLS.find((x) => x.id === schoolId)!;
    const all = getAllApplicants().filter((a) => a.schoolId === schoolId);
    // If interviews are enabled, Accepted should combine both FinalYear and Interview accepted apps
    const visible = s.interviewEnabled ? all.filter((a) => a.status === "Accepted") : all.filter((a) => a.status === "Accepted" && a.applicationType === "FinalYear");
    setItems(visible);
  }, [user]);

  return (
    <DashboardShell title="EduLink" subtitle="School Admin" items={NAV}>
      <div className="mx-auto max-w-6xl space-y-6">
        <h1 className="text-2xl font-bold">Accepted Students</h1>
        <div className="rounded-xl border bg-card p-4">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-2">Name</th>
                <th className="px-4 py-2">Type</th>
                <th className="px-4 py-2">Admission Date</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((it) => (
                <tr key={it.id}>
                  <td className="px-4 py-3 font-medium">{it.studentName}</td>
                  <td className="px-4 py-3">{it.applicationType}</td>
                  <td className="px-4 py-3">{new Date(it.submittedAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">{it.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
