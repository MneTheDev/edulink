import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DashboardShell, type NavItem } from "@/components/Sidebar";
import { StatCard } from "@/components/StatCard";
import { useAuth, loadRegisteredStudents, verifyStudent, flagStudent, type Student } from "@/lib/auth";
import { REGIONS, SCHOOLS } from "@/lib/mock-data";
import { LayoutDashboard, FileText, School as SchoolIcon, TrendingUp, AlertTriangle, TrendingDown, Clock, Users } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export const Route = createFileRoute("/gov-admin")({
  component: GovAdminPage,
});

const NAV: NavItem[] = [
  { label: "National Analytics", to: "/gov-admin", icon: <LayoutDashboard className="h-4 w-4" /> },
];

function GovAdminPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      navigate({ to: "/login" });
      return;
    }
    if (!loading && user && user.role !== "gov_admin") {
      navigate({ to: "/login" });
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    setStudents(loadRegisteredStudents());
  }, []);

  useEffect(() => {
    const handler = () => setStudents(loadRegisteredStudents());
    window.addEventListener("edulink:app-status-changed", handler as EventListener);
    return () => window.removeEventListener("edulink:app-status-changed", handler as EventListener);
  }, []);

  if (loading || !user) return null;

  const totalCap = SCHOOLS.reduce((s, x) => s + x.capacity, 0);
  const totalFilled = SCHOOLS.reduce((s, x) => s + x.filled, 0);
  const verifiedCount = students.filter((s) => s.verified).length;
  const flaggedCount = students.filter((s) => !!s.flaggedReason).length;

  const stats = useMemo(() => ({
    schools: SCHOOLS.length,
    applications: totalFilled * 3 + 1280,
    utilization: Math.round((totalFilled / totalCap) * 100),
    avgFees: Math.round(SCHOOLS.reduce((s, x) => s + x.fees, 0) / SCHOOLS.length),
    interviewReady: SCHOOLS.filter((s) => s.interviewEnabled).length,
    registeredStudents: students.length,
    verifiedStudents: verifiedCount,
    flaggedStudents: flaggedCount,
  }), [students.length, verifiedCount, flaggedCount, totalCap, totalFilled]);

  const perRegion = useMemo(
    () => REGIONS.map((r) => {
      const schools = SCHOOLS.filter((s) => s.region === r);
      const applications = schools.reduce((s, x) => s + x.filled, 0) * 3;
      return { region: r, applications, schools: schools.length };
    }),
    []
  );

  const overcrowded = useMemo(
    () => SCHOOLS.filter((s) => s.filled / s.capacity >= 0.9)
      .sort((a, b) => (b.filled / b.capacity) - (a.filled / a.capacity))
      .slice(0, 5),
    []
  );

  const underperforming = useMemo(
    () => SCHOOLS.filter((s) => s.filled / s.capacity < 0.55)
      .sort((a, b) => (a.filled / a.capacity) - (b.filled / b.capacity))
      .slice(0, 5),
    []
  );

  return (
    <DashboardShell title="EduLink" subtitle="Government Portal" items={NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">National Education Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">Real-time overview of high school admissions across Eswatini.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <StatCard label="Total applications" value={stats.applications.toLocaleString()} icon={<FileText className="h-5 w-5" />} accent="primary" />
          <StatCard label="Active schools" value={stats.schools} icon={<SchoolIcon className="h-5 w-5" />} accent="accent" />
          <StatCard label="Interview-ready" value={stats.interviewReady} icon={<Clock className="h-5 w-5" />} accent="primary" />
          <StatCard label="National utilization" value={`${stats.utilization}%`} icon={<TrendingUp className="h-5 w-5" />} accent="success" />
          <StatCard label="Avg. annual fees" value={`E ${stats.avgFees.toLocaleString()}`} icon={<TrendingUp className="h-5 w-5" />} accent="warning" />
          <StatCard label="Registered students" value={stats.registeredStudents} icon={<Users className="h-5 w-5" />} accent="secondary" />
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-card)]">
          <h2 className="text-base font-semibold text-foreground">Applications per region</h2>
          <p className="text-sm text-muted-foreground">Distribution of Form 1 admissions across the four regions.</p>
          <div className="mt-6 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perRegion}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="region" stroke="var(--color-muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="applications" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <ListPanel
            title="Overcrowded schools"
            icon={<AlertTriangle className="h-4 w-4 text-destructive" />}
            description="Operating at 90%+ capacity"
            rows={overcrowded.map((s) => ({
              key: s.id,
              name: s.name,
              region: s.region,
              meta: `${s.filled}/${s.capacity} • ${Math.round((s.filled / s.capacity) * 100)}%`,
              metaColor: "text-destructive",
            }))}
          />
          <ListPanel
            title="Underperforming schools"
            icon={<TrendingDown className="h-4 w-4 text-warning-foreground" />}
            description="Below 55% capacity utilization"
            rows={underperforming.map((s) => ({
              key: s.id,
              name: s.name,
              region: s.region,
              meta: `${s.filled}/${s.capacity} • ${Math.round((s.filled / s.capacity) * 100)}%`,
              metaColor: "text-muted-foreground",
            }))}
          />
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-card)]">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">National student registry</h2>
              <p className="text-sm text-muted-foreground">View registered profiles, verify identities, and flag duplicates.</p>
            </div>
            <div className="rounded-full bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">
              {students.length} records
            </div>
          </div>
          <div className="grid gap-3">
            {students.length === 0 ? (
              <div className="rounded-xl border border-dashed bg-background p-6 text-center text-sm text-muted-foreground">
                No registered students yet.
              </div>
            ) : students.map((student) => (
              <div key={student.id} className="rounded-xl border bg-background p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-foreground">{student.fullName}</div>
                    <div className="text-xs text-muted-foreground">{student.nationalId} · {student.email}</div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className={`rounded-full px-2 py-1 ${student.verified ? "bg-success/10 text-success" : "bg-secondary/10 text-muted-foreground"}`}>
                      {student.verified ? "Verified" : "Unverified"}
                    </span>
                    {student.flaggedReason ? (
                      <span className="rounded-full bg-destructive/10 px-2 py-1 text-destructive">Flagged</span>
                    ) : null}
                  </div>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="text-sm text-muted-foreground">Phone: {student.phoneNumber}</div>
                  <div className="text-sm text-muted-foreground">Current school: {student.currentSchool}</div>
                  <div className="text-sm text-muted-foreground">Grade: {student.gradeLevel}</div>
                  <div className="text-sm text-muted-foreground">Created: {new Date(student.createdAt).toLocaleDateString()}</div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const updated = verifyStudent(student.id);
                      if (updated) setStudents((prev) => prev.map((item) => item.id === updated.id ? updated : item));
                    }}
                    className="inline-flex h-9 items-center justify-center rounded-md bg-success px-4 text-sm font-semibold text-success-foreground hover:bg-success/90"
                  >Verify</button>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = flagStudent(student.id, student.flaggedReason ? null : "Needs duplicate review");
                      if (updated) setStudents((prev) => prev.map((item) => item.id === updated.id ? updated : item));
                    }}
                    className="inline-flex h-9 items-center justify-center rounded-md border px-4 text-sm font-medium text-foreground hover:bg-secondary"
                  >{student.flaggedReason ? "Clear flag" : "Flag"}</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

function ListPanel({ title, icon, description, rows }: {
  title: string; icon: React.ReactNode; description: string;
  rows: { key: string; name: string; region: string; meta: string; metaColor: string }[];
}) {
  return (
    <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-card)]">
      <div className="mb-1 flex items-center gap-2">{icon}<h2 className="text-base font-semibold text-foreground">{title}</h2></div>
      <p className="mb-4 text-sm text-muted-foreground">{description}</p>
      <ul className="divide-y">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center justify-between py-3">
            <div>
              <div className="text-sm font-medium text-foreground">{r.name}</div>
              <div className="text-xs text-muted-foreground">{r.region} Region</div>
            </div>
            <div className={`text-sm font-semibold ${r.metaColor}`}>{r.meta}</div>
          </li>
        ))}
        {rows.length === 0 && <li className="py-4 text-center text-sm text-muted-foreground">No schools in this category.</li>}
      </ul>
    </div>
  );
}
