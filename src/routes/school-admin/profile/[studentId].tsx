import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { DashboardShell } from "@/components/Sidebar";
import { getAllApplicants, type SchoolApplicant } from "@/lib/school-admin";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/school-admin/profile/studentId")({ component: StudentProfile });

export default function StudentProfile() {
  const params = useParams() as any;
  const studentId = params.studentId as string;
  const [apps, setApps] = useState<SchoolApplicant[]>([]);

  useEffect(() => {
    const all = getAllApplicants();
    const found = all.filter((a) => {
      if (!studentId) return false;
      const slug = a.studentName.toLowerCase().replace(/\s+/g, "-");
      return a.id === studentId || a.nationalId === studentId || slug === studentId;
    });
    setApps(found);
  }, [studentId]);

  const maskPhone = (phone?: string) => {
    if (!phone) return "-";
    const last = phone.slice(-3);
    const start = phone.slice(0, Math.max(0, phone.length - 6));
    return `${start}***${last}`;
  };

  if (!studentId) return <div className="p-4">No student specified.</div>;

  return (
    <DashboardShell title="EduLink" subtitle="Student profile" items={[]}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link to="/school-admin" className="underline">School Admin</Link>
          <span>/</span>
          <span className="font-medium">Student profile</span>
        </div>

        <h1 className="text-2xl font-bold">Student profile</h1>

        {apps.length === 0 ? (
          <div className="rounded-xl border bg-card p-6">No applications found for <span className="font-medium">{studentId}</span>.</div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border bg-card p-4">
              <p className="text-sm text-muted-foreground">Student</p>
              <h2 className="text-lg font-semibold">{apps[0].studentName}</h2>
              <p className="text-sm">National ID: {apps[0].nationalId}</p>
              <p className="text-sm">Phone: <a href={`tel:${apps[0].phone}`} className="text-primary hover:underline">{maskPhone(apps[0].phone)}</a></p>
            </div>

            <div className="rounded-xl border bg-background p-4">
              <h3 className="text-base font-semibold">Applications</h3>
              <ul className="mt-3 space-y-2">
                {apps.map((a) => (
                  <li key={a.id} className="flex items-center justify-between rounded-md border bg-card p-3">
                    <div>
                      <div className="font-medium">{a.schoolId} · {a.applicationType}</div>
                      <div className="text-sm text-muted-foreground">Submitted: {new Date(a.submittedAt).toLocaleDateString()}</div>
                    </div>
                    <div className="text-sm text-muted-foreground">Status: {a.status}</div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
