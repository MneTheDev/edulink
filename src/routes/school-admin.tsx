import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DashboardShell, type NavItem } from "@/components/Sidebar";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/lib/auth";
import { SCHOOLS, type Applicant } from "@/lib/mock-data";
import { loadSchoolApplicants, saveSchoolApplicants, updateApplicantStatus, type SchoolApplicant } from "@/lib/school-admin";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { LayoutDashboard, Users, Settings, FileCheck2, Clock, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/school-admin")({
  component: SchoolAdminPage,
});

const NAV: NavItem[] = [
  { label: "Dashboard", to: "/school-admin", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Final Year", to: "/school-admin/final-year", icon: <FileCheck2 className="h-4 w-4" /> },
  { label: "Interview", to: "/school-admin/interview", icon: <Clock className="h-4 w-4" /> },
  { label: "Accepted", to: "/school-admin/accepted", icon: <CheckCircle2 className="h-4 w-4" /> },
  { label: "Waitlisted", to: "/school-admin/waitlisted", icon: <Users className="h-4 w-4" /> },
  { label: "Rejected", to: "/school-admin/rejected", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Settings", to: "/school-admin/settings", icon: <Settings className="h-4 w-4" /> },
];

function SchoolAdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [schoolId, setSchoolId] = useState<string>(SCHOOLS[0].id);
  const [applicants, setApplicants] = useState<(Applicant | SchoolApplicant)[]>([]);
  const [capacity, setCapacity] = useState<number>(SCHOOLS[0].capacity);
  const [filled, setFilled] = useState<number>(SCHOOLS[0].filled);
  const [filter, setFilter] = useState<string>("All");
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const handleViewDetails = (applicant: Applicant) => {
    setSelectedApplicant(applicant);
    setDetailsOpen(true);
  };

  const handleCloseDetails = () => {
    setDetailsOpen(false);
    setSelectedApplicant(null);
  };

  useEffect(() => {
    if (!user) { navigate({ to: "/login" }); return; }
  }, [user, navigate]);

  useEffect(() => {
    const s = SCHOOLS.find((x) => x.id === schoolId)!;
    const loaded = loadSchoolApplicants(schoolId) as any[];
    // If interviews are disabled for the selected school, hide interview-type applicants
    const visible = s.interviewEnabled ? loaded : loaded.filter((a) => a.applicationType === "FinalYear");
    setApplicants(visible as any);
    setCapacity(s.capacity);
    setFilled(s.filled);
  }, [schoolId]);

  // Helpers for masking contact info
  const maskPhone = (phone?: string) => {
    if (!phone) return "-";
    // show country code and last 3 digits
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

  const updateStatus = (id: string, status: Applicant["status"]) => {
    const updated = updateApplicantStatus(schoolId, id, status as any);
    if (!updated) return;
    // adjust filled count heuristically
    setApplicants((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    // persist
    saveSchoolApplicants(schoolId, (loadSchoolApplicants(schoolId) as any));
  };

  const stats = useMemo(() => ({
    total: applicants.length,
    pending: applicants.filter((a) => a.status === "Pending").length,
    accepted: applicants.filter((a) => a.status === "Accepted").length,
    slotsLeft: Math.max(0, capacity - filled),
  }), [applicants, capacity, filled]);

  const filtered = filter === "All" ? applicants : applicants.filter((a) => a.status === filter);

  // build NAV dynamically so Interview is hidden when disabled
  const currentSchool = SCHOOLS.find((s) => s.id === schoolId)!;
  const navItems = NAV.filter((n) => {
    if (n.to === "/school-admin/interview" && !currentSchool.interviewEnabled) return false;
    return true;
  });

  return (
    <DashboardShell title="EduLink" subtitle="School Admin" items={navItems}>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">School Admin Dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground">Manage applications and capacity for your school.</p>
          </div>
          <div className="flex items-center gap-3">
            <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="h-10 rounded-md border border-input bg-card px-3 text-sm">
              {SCHOOLS.slice(0, 20).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <span className="rounded-full bg-secondary px-3 py-2 text-xs font-semibold text-muted-foreground">
              {SCHOOLS.find((s) => s.id === schoolId)?.interviewEnabled ? "Interview enabled" : "Interview disabled"}
            </span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total applications" value={stats.total} icon={<FileCheck2 className="h-5 w-5" />} accent="primary" />
          <StatCard label="Pending review" value={stats.pending} icon={<Clock className="h-5 w-5" />} accent="warning" />
          <StatCard label="Accepted" value={stats.accepted} icon={<CheckCircle2 className="h-5 w-5" />} accent="success" />
          <StatCard label="Available slots" value={stats.slotsLeft} icon={<Users className="h-5 w-5" />} accent="accent" />
        </div>

        {/* Capacity management */}
        <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-card)]">
          <div className="mb-4 flex items-center gap-2">
            <Settings className="h-4 w-4 text-accent" />
            <h2 className="text-base font-semibold text-foreground">Capacity management</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Total capacity (Form 1)</label>
              <input type="number" value={capacity} min={filled} onChange={(e) => setCapacity(Number(e.target.value))} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Currently enrolled</label>
              <div className="flex h-10 items-center rounded-md border bg-background px-3 text-sm">{filled}</div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Utilization</label>
              <div className="flex h-10 items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div className={`h-full ${filled / capacity > 0.9 ? "bg-destructive" : "bg-success"}`} style={{ width: `${Math.min(100, (filled / capacity) * 100)}%` }} />
                </div>
                <span className="text-sm font-medium">{Math.round((filled / capacity) * 100)}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Applicants table */}
        <div className="rounded-xl border bg-card shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
            <h2 className="text-base font-semibold text-foreground">Applicants</h2>
            <div className="flex gap-1 rounded-md bg-secondary p-1 text-xs font-medium">
              {(["All", "Pending", "Accepted", "Waitlisted", "Rejected"] as const).map((f) => (
                <button key={f} onClick={() => setFilter(f)} className={`rounded px-3 py-1.5 transition-colors ${filter === f ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>{f}</button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-background text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-5 py-3 font-medium">Region</th>
                  <th className="px-5 py-3 font-medium">Score</th>
                  <th className="px-5 py-3 font-medium">Preference</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((a) => (
                  <tr key={a.id} className="hover:bg-background/60">
                    <td className="px-5 py-3 font-medium text-foreground">{a.studentName}</td>
                    <td className="px-5 py-3 text-muted-foreground">{a.region}</td>
                    <td className="px-5 py-3">
                      <span className={`font-semibold ${a.score >= 80 ? "text-success" : a.score >= 70 ? "text-foreground" : "text-muted-foreground"}`}>{a.score}%</span>
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">#{a.preferenceRank}</td>
                    <td className="px-5 py-3"><StatusBadge status={a.status} /></td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button onClick={() => handleViewDetails(a)} className="rounded-md bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/20">Details</button>
                        <button onClick={() => updateStatus(a.id, "Accepted")} className="rounded-md bg-success/10 px-2.5 py-1 text-xs font-medium text-success hover:bg-success/20">Accept</button>
                        <button onClick={() => updateStatus(a.id, "Waitlisted")} className="rounded-md bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent hover:bg-accent/20">Waitlist</button>
                        <button onClick={() => updateStatus(a.id, "Rejected")} className="rounded-md bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/20">Reject</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Drawer open={detailsOpen} onOpenChange={(open) => {
          setDetailsOpen(open);
          if (!open) setSelectedApplicant(null);
        }}>
          <DrawerContent className="h-[calc(100vh-5.5rem)] max-h-[90vh] overflow-hidden flex flex-col">
            <DrawerHeader>
              <DrawerTitle>Applicant details</DrawerTitle>
              <DrawerDescription>{selectedApplicant?.studentName}</DrawerDescription>
            </DrawerHeader>

            <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-6">
              {selectedApplicant ? (
                <div className="space-y-6">
                  <div className="grid gap-4 rounded-xl border bg-background p-4 shadow-sm sm:grid-cols-2">
                    <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Applicant info</p>
                    <div className="mt-2 space-y-2 text-sm text-foreground">
                      <p><span className="font-medium">Name:</span> {selectedApplicant.studentName}</p>
                      <p><span className="font-medium">Region:</span> {selectedApplicant.region}</p>
                      <p><span className="font-medium">Gender:</span> {selectedApplicant.gender}</p>
                      <p><span className="font-medium">DOB:</span> {selectedApplicant.dateOfBirth}</p>
                      <p><span className="font-medium">Primary school:</span> {selectedApplicant.primarySchool}</p>
                      <p><span className="font-medium">National ID:</span> {selectedApplicant.nationalId}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Academic results</p>
                    <div className="mt-2 space-y-2 text-sm text-foreground">
                      <p><span className="font-medium">Exam:</span> {selectedApplicant.results.examName}</p>
                      <p><span className="font-medium">Year:</span> {selectedApplicant.results.year}</p>
                      <p><span className="font-medium">Total score:</span> {selectedApplicant.results.totalScore}</p>
                      <p><span className="font-medium">Average grade:</span> {selectedApplicant.results.averageGrade}</p>
                      <p><span className="font-medium">Remarks:</span> {selectedApplicant.results.remarks}</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border bg-background p-4 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Parent / guardian details</p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {selectedApplicant.parentDetails.map((parent) => (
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
                    <p className="text-xs text-muted-foreground">{selectedApplicant.primarySubjects.length} subjects</p>
                  </div>
                  <div className="mt-4 overflow-y-auto rounded-lg border border-secondary/20 bg-secondary/5 p-3 text-sm min-h-[24rem]">
                    <ul className="space-y-2">
                      {selectedApplicant.primarySubjects.map((subject) => (
                        <li key={`${subject.subject}-${subject.score}`} className="grid grid-cols-[1fr_auto_auto] gap-4 rounded-lg bg-background px-4 py-3 shadow-sm">
                          <span className="font-medium text-foreground">{subject.subject}</span>
                          <span className="text-muted-foreground">{subject.score}%</span>
                          <span className="font-semibold text-foreground">{subject.symbol}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 text-sm text-muted-foreground">No applicant selected.</div>
            )}

            </div>

            <DrawerFooter>
              <button type="button" onClick={handleCloseDetails} className="w-full rounded-md bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary/90">Close</button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </div>
    </DashboardShell>
  );
}
