import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell, type NavItem } from "@/components/Sidebar";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import {
  useAuth,
  getRegisteredStudent,
  loadApplication,
  computeApplicationProgress,
  type StudentApplication,
} from "@/lib/auth";
import { getSchool } from "@/lib/mock-data";
import {
  LayoutDashboard, FileEdit, School as SchoolIcon, Bell,
  CheckCircle2, ClipboardList, Mail, FileText, ArrowRight, Plus,
} from "lucide-react";

const APPLY_ROUTE = "/student/apply";

export const Route = createFileRoute("/student")({
  component: StudentDashboard,
});

const NAV: NavItem[] = [
  { label: "Dashboard", to: "/student", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "My Application", to: APPLY_ROUTE, icon: <FileEdit className="h-4 w-4" /> },
  { label: "Browse Schools", to: "/schools", icon: <SchoolIcon className="h-4 w-4" /> },
];

function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [app, setApp] = useState<StudentApplication | null>(null);

  useEffect(() => {
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    if (user.role !== "student") {
      navigate({ to: "/login" });
      return;
    }
    const registeredStudent = getRegisteredStudent(user);
    if (!registeredStudent) {
      navigate({ to: "/register" });
      return;
    }
    setApp(loadApplication());
  }, [user, navigate]);

  useEffect(() => {
    const handler = () => setApp(loadApplication());
    window.addEventListener("edulink:app-status-changed", handler as EventListener);
    return () => window.removeEventListener("edulink:app-status-changed", handler as EventListener);
  }, []);

  // Debug: log clicks at document level to see if click events reach the page
  useEffect(() => {
    const handler = (e: Event) => {
      // eslint-disable-next-line no-console
      console.log('document click:', (e.target as Element)?.outerHTML?.slice?.(0, 200));
    };
    document.addEventListener('click', handler, true);
    return () => document.removeEventListener('click', handler, true);
  }, []);

  if (!user) return null;

  const progress = computeApplicationProgress(app);
  const status = app?.status ?? "Draft";
  const primary = app?.schoolIds[0] ? getSchool(app.schoolIds[0]) : null;
  const hasDraft = !!app && app.schoolIds.length > 0;

  return (
    <DashboardShell title="EduLink" subtitle="Student Portal" items={NAV}>
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Welcome back, {user.name.split(" ")[0]} 👋</h1>
          <p className="mt-1 text-sm text-muted-foreground">Here's the current status of your high school application.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Application status" value={status} icon={<ClipboardList className="h-5 w-5" />} accent="primary" />
          <StatCard label="Schools selected" value={app?.schoolIds.length ?? 0} icon={<SchoolIcon className="h-5 w-5" />} accent="accent" />
          <StatCard label="Completion" value={`${progress}%`} icon={<CheckCircle2 className="h-5 w-5" />} accent="success" />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            {!hasDraft ? (
              <EmptyDraftCard />
            ) : (
              <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-card)]">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Draft Application</div>
                      <h2 className="text-lg font-semibold text-foreground">{primary?.name ?? "Selected school"}</h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {primary?.region} Region · {app?.schoolIds.length} school{app && app.schoolIds.length === 1 ? "" : "s"} on application
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={status} />
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Progress</span><span className="font-medium text-foreground">{progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                  </div>
                </div>
                {primary?.interviewEnabled && (
                  <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
                    <div className="font-semibold">Interview pathway available</div>
                    <p className="mt-1 text-muted-foreground">Your selected primary school may schedule an interview once your application is submitted.</p>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    onClick={() => { console.log('Dashboard Continue Applying clicked'); navigate({ to: APPLY_ROUTE }); }}
                    className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                  >
                    {app?.submittedAt ? "View application" : "Continue Applying"} <ArrowRight className="h-4 w-4" />
                  </button>
                  <Link to="/schools" className="inline-flex h-10 items-center gap-2 rounded-md border px-5 text-sm font-medium text-foreground hover:bg-secondary">
                    <Plus className="h-4 w-4" /> Add another school
                  </Link>
                </div>
              </div>
            )}

            <StatusTimeline status={status} />
          </div>

          <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-card)]">
            <div className="mb-4 flex items-center gap-2">
              <Bell className="h-4 w-4 text-accent" />
              <h2 className="text-base font-semibold text-foreground">Notifications</h2>
            </div>
            <ul className="space-y-3 text-sm">
              <NotificationItem icon={<Mail className="h-4 w-4" />} title="Welcome to EduLink" desc="Your account was created successfully." time="just now" />
              <NotificationItem icon={<Bell className="h-4 w-4" />} title="Application window open" desc="Form 1 admissions close Nov 30, 2026." time="2d" />
              <NotificationItem icon={<CheckCircle2 className="h-4 w-4" />} title="SMS alerts enabled" desc="We'll text you when your status changes." time="2d" />
            </ul>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

function EmptyDraftCard() {
  const navigate = useNavigate();

  return (
    <div className="rounded-xl border border-dashed bg-card p-8 text-center shadow-[var(--shadow-card)]">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <FileEdit className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-semibold text-foreground">No application yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">Browse schools and click <span className="font-medium text-foreground">Apply</span> on one to start, or jump straight into filling your details.</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => { console.log('EmptyDraft Start Application clicked'); navigate({ to: APPLY_ROUTE }); }}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Start Application <ArrowRight className="h-4 w-4" />
        </button>
        <Link to="/schools" className="inline-flex h-10 items-center gap-2 rounded-md border px-5 text-sm font-medium text-foreground hover:bg-secondary">
          Browse schools
        </Link>
      </div>
    </div>
  );
}

function StatusTimeline({ status }: { status: StudentApplication["status"] }) {
  const stages: StudentApplication["status"][] = ["Draft", "In Progress", "Submitted"];
  const order: Record<string, number> = { Draft: 0, "In Progress": 1, Submitted: 2, Pending: 2, Accepted: 3, Rejected: 3, Waitlisted: 3 };
  const idx = order[status] ?? 0;
  return (
    <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-card)]">
      <h3 className="mb-4 text-sm font-semibold text-foreground">Application progress</h3>
      <ol className="flex items-center">
        {stages.map((s, i) => {
          const done = i <= idx;
          const active = i === idx;
          return (
            <li key={s} className="flex flex-1 items-center">
              <div className="flex items-center gap-2">
                <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                  done ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                }`}>{i + 1}</div>
                <span className={`text-xs ${active ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{s}</span>
              </div>
              {i < stages.length - 1 && <div className={`mx-3 h-px flex-1 ${i < idx ? "bg-primary" : "bg-border"}`} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function NotificationItem({ icon, title, desc, time }: { icon: React.ReactNode; title: string; desc: string; time: string }) {
  return (
    <li className="flex gap-3">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">{icon}</div>
      <div className="flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-foreground">{title}</span>
          <span className="text-xs text-muted-foreground">{time}</span>
        </div>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
    </li>
  );
}
