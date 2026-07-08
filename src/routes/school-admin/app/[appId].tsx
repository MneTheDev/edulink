import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { invokeEdgeFn } from "@/services/edge";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/Sidebar";
import { useAuth } from "@/lib/auth";
import { getAllApplicants, updateApplicantStatus, type SchoolApplicant } from "@/lib/school-admin";

export const Route = createFileRoute("/school-admin/app/appId")({ component: ApplicationDetails });

export default function ApplicationDetails() {
  const { user } = useAuth();
  const params = useParams();
  const id = (params as any).appId as string;
  const [app, setApp] = useState<SchoolApplicant | null>(null);

  const maskPhone = (phone?: string) => {
    if (!phone) return "-";
    const last = phone.slice(-3);
    const start = phone.slice(0, Math.max(0, phone.length - 6));
    return `${start}***${last}`;
  };

  const maskEmail = (email?: string) => {
    if (!email) return "-";
    const parts = email.split("@");
    if (parts.length !== 2) return email;
    const [local, domain] = parts;
    if (local.length <= 2) return `*@${domain}`;
    const visible = local.slice(0, 1);
    return `${visible}***@${domain}`;
  };

  useEffect(() => {
    if (!user) return;
    const all = getAllApplicants();
    const found = all.find((a) => a.id === id) ?? null;
    setApp(found as any);
  }, [user, id]);

  if (!app) return <div className="p-4">Application not found</div>;

  const doAction = (status: SchoolApplicant["status"]) => {
    updateApplicantStatus(app.schoolId, app.id, status);
    const refreshed = getAllApplicants().find((a) => a.id === app.id) as SchoolApplicant;
    setApp(refreshed);
  };

  const handleResendSms = async () => {
    try {
      await invokeEdgeFn('sms-resend', { application_id: app.id });
      // naive UI refresh: re-read app
      const refreshed = getAllApplicants().find((a) => a.id === app.id) as SchoolApplicant;
      setApp(refreshed);
      alert('SMS resend requested');
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Resend SMS failed', e);
      alert('Resend SMS failed');
    }
  };

  return (
    <DashboardShell title="EduLink" subtitle="Application Details" items={[]}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link to="/school-admin" className="underline">School Admin</Link>
          <span>/</span>
          <Link to={`/school-admin/${app.applicationType === "FinalYear" ? "final-year" : "interview"}`} className="underline">{app.applicationType === "FinalYear" ? "Final Year" : "Interview"}</Link>
          <span>/</span>
          <span className="font-medium">{app.studentName}</span>
        </div>
        <h1 className="text-2xl font-bold">{app.studentName}</h1>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Type: {app.applicationType} · Status: {app.status}</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Applicant</p>
              <div className="mt-2 text-sm">
                <p><strong>Primary school:</strong> {app.primarySchool}</p>
                <p><strong>Region:</strong> {app.region}</p>
                <p><strong>National ID:</strong> {app.nationalId}</p>
                <p><strong>DOB:</strong> {app.dateOfBirth}</p>
                <p><strong>Gender:</strong> {app.gender}</p>
                <p><strong>Phone:</strong> <a href={`tel:${app.phone}`} className="text-primary hover:underline">{maskPhone(app.phone)}</a></p>
                <p><strong>Email:</strong> <a href={`mailto:${app.email}`} className="text-primary hover:underline">{maskEmail(app.email)}</a></p>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Scores</p>
              <div className="mt-2 text-sm">
                <p><strong>Score:</strong> {app.score}%</p>
                <p><strong>Midterm:</strong> {app.midtermMarks ?? "N/A"}</p>
                <p className="mt-2 text-xs font-semibold text-muted-foreground">Exam</p>
                <div className="mt-1 text-sm">
                  <p><strong>{app.results?.examName}</strong> — {app.results?.year}</p>
                  <p><strong>Total:</strong> {app.results?.totalScore}</p>
                  <p><strong>Average:</strong> {app.results?.averageGrade}</p>
                  <p className="text-sm text-muted-foreground">{app.results?.remarks}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-background p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Parent / guardian details</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {app.parentDetails?.map((parent) => (
                <div key={parent.name} className="rounded-lg bg-secondary/10 p-3">
                  <p className="text-sm font-semibold text-foreground">{parent.relationship}</p>
                  <p className="text-sm text-muted-foreground">{parent.name}</p>
                  <p className="mt-2 text-sm"><span className="font-medium">Phone:</span> <a href={`tel:${parent.phone}`} className="text-primary hover:underline">{maskPhone(parent.phone)}</a></p>
                  <p className="text-sm"><span className="font-medium">Email:</span> <a href={`mailto:${parent.email}`} className="text-primary hover:underline">{maskEmail(parent.email)}</a></p>
                  <p className="text-sm"><span className="font-medium">Occupation:</span> {parent.occupation}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border bg-background p-4 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Primary subjects</p>
                <p className="text-sm text-muted-foreground">Subject list with score and symbol</p>
              </div>
              <p className="text-xs text-muted-foreground">{app.primarySubjects?.length ?? 0} subjects</p>
            </div>
            <div className="mt-4 overflow-y-auto rounded-lg border border-secondary/20 bg-secondary/5 p-3 text-sm min-h-[12rem]">
              <ul className="space-y-2">
                {app.primarySubjects?.map((subject) => (
                  <li key={`${subject.subject}-${subject.score}`} className="grid grid-cols-[1fr_auto_auto] gap-4 rounded-lg bg-background px-4 py-3 shadow-sm">
                    <span className="font-medium text-foreground">{subject.subject}</span>
                    <span className="text-muted-foreground">{subject.score}%</span>
                    <span className="font-semibold text-foreground">{subject.symbol}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-6 flex gap-2">
            <button onClick={() => doAction("Accepted")} className="rounded-md bg-success/10 px-3 py-2 text-success">Accept</button>
            <button onClick={() => doAction("Waitlisted")} className="rounded-md bg-accent/10 px-3 py-2 text-accent">Waitlist</button>
            <button onClick={() => doAction("Rejected")} className="rounded-md bg-destructive/10 px-3 py-2 text-destructive">Reject</button>
            <button onClick={handleResendSms} className="rounded-md border px-3 py-2 text-sm">Resend SMS</button>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
