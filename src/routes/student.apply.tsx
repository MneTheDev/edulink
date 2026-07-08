import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, type DragEvent } from "react";
import { DashboardShell, type NavItem } from "@/components/Sidebar";
import { Stepper } from "@/components/Stepper";
import {
  useAuth,
  getRegisteredStudent,
  loadApplication,
  saveApplication,
  emptyApplication,
  computeApplicationProgress,
  type StudentApplication,
} from "@/lib/auth";
import { REGIONS, getSchool } from "@/lib/mock-data";
import {
  LayoutDashboard, FileEdit, School as SchoolIcon,
  CheckCircle2, Upload, FileText, X, ArrowUp, ArrowDown,
} from "lucide-react";

export const Route = createFileRoute("/student/apply")({
  component: ApplyTrackLanding,
});

const NAV: NavItem[] = [
  { label: "Dashboard", to: "/student", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "My Application", to: "/student/apply", icon: <FileEdit className="h-4 w-4" /> },
  { label: "Browse Schools", to: "/schools", icon: <SchoolIcon className="h-4 w-4" /> },
];

const STEPS = [
  "Personal",
  "Contact",
  "Guardian",
  "Results",
  "ID / Passport",
  "Review",
];

function ApplyTrackLanding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const registeredStudent = getRegisteredStudent(user);
  const [app, setApp] = useState<StudentApplication | null>(null);

  useEffect(() => {
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    if (!registeredStudent) {
      navigate({ to: "/register" });
      return;
    }
    const existing = loadApplication();
    if (existing) {
      const syncApp = { ...existing, studentId: registeredStudent.id };
      setApp(syncApp);
      saveApplication(syncApp);
    } else {
      setApp(emptyApplication(registeredStudent.id));
    }
  }, [user, registeredStudent, navigate]);

  if (!user || !app) return null;

  const primarySchool = app.schoolIds[0] ? getSchool(app.schoolIds[0]) : null;
  const hasSchool = !!primarySchool;

  if (!hasSchool) {
    return (
      <DashboardShell title="EduLink" subtitle="Student Portal" items={NAV}>
        <div className="mx-auto max-w-xl rounded-xl border bg-card p-10 text-center shadow-[var(--shadow-elevated)]">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/15 text-primary">
            <FileEdit className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Choose a school first</h1>
          <p className="mt-2 text-muted-foreground">Browse schools and click Apply to start your application. You can select a Final Year or Interview track after choosing a school.</p>
          <Link to="/schools" className="mt-6 inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Browse schools</Link>
        </div>
      </DashboardShell>
    );
  }

  const currentTrack = app.applicationType;
  const interviewEnabled = primarySchool?.interviewEnabled;

  return (
    <DashboardShell title="EduLink" subtitle="Application options" items={NAV}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Choose your admissions pathway</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {interviewEnabled
                  ? "This school supports two tracks. Pick the path that matches your application and interview preference."
                  : "This school uses the standard Final Year admissions track."}
              </p>
            </div>
            <div className="rounded-full border border-primary/20 bg-primary/5 px-4 py-2 text-sm font-medium text-primary">
              Current track: {currentTrack === "Interview" ? "Interview" : "Final Year"}
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <div className="rounded-3xl border bg-background p-6 shadow-sm">
              <div className="mb-3 flex items-center gap-3 text-sm font-semibold text-foreground">
                <span className="rounded-full bg-primary/10 px-2 py-1">Final Year</span>
                <span className="rounded-full bg-secondary/10 px-2 py-1 text-muted-foreground">Standard track</span>
              </div>
              <p className="text-sm text-muted-foreground">Use the standard admissions workflow and submit your results, ID documents, and school preferences.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/student/apply/final-year" className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Start Final Year</Link>
                {currentTrack === "FinalYear" && <span className="inline-flex items-center rounded-full bg-success/10 px-3 py-2 text-sm font-medium text-success">Continue saved Final Year</span>}
              </div>
            </div>

            <div className={`rounded-3xl border p-6 shadow-sm ${interviewEnabled ? "bg-background" : "bg-slate-50 opacity-70"}`}>
              <div className="mb-3 flex items-center gap-3 text-sm font-semibold text-foreground">
                <span className="rounded-full bg-success/10 px-2 py-1">Interview</span>
                <span className="rounded-full bg-secondary/10 px-2 py-1 text-muted-foreground">Interview track</span>
              </div>
              <p className="text-sm text-muted-foreground">A school interview is part of the review process. Submit your application and wait for an interview invitation.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to={interviewEnabled ? "/student/apply/interview" : "/student/apply/final-year"}
                  className="inline-flex h-11 items-center justify-center rounded-md bg-success px-5 text-sm font-semibold text-success-foreground hover:bg-success/90"
                >
                  {interviewEnabled ? "Start Interview Track" : "Use Final Year track"}
                </Link>
                {currentTrack === "Interview" && interviewEnabled && <span className="inline-flex items-center rounded-full bg-success/10 px-3 py-2 text-sm font-medium text-success">Continue saved Interview</span>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

export function ApplyWizard({ track }: { track: "FinalYear" | "Interview" }) {
  const { user } = useAuth();
  const registeredStudent = getRegisteredStudent(user);
  const navigate = useNavigate();
  const [submitted, setSubmitted] = useState(false);
  const [app, setApp] = useState<StudentApplication>(() => emptyApplication(registeredStudent?.id ?? ""));
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    if (!registeredStudent) {
      navigate({ to: "/register" });
      return;
    }
    const existing = loadApplication();
    if (existing) {
      const synced = { ...existing, applicationType: track, studentId: registeredStudent.id };
      setApp(synced);
      setStep(Math.min(existing.currentStep ?? 0, STEPS.length - 1));
      saveApplication(synced);
    } else {
      setApp((a) => ({
        ...a,
        studentId: registeredStudent.id,
        profile: { ...a.profile, fullName: user.name },
        applicationType: track,
      }));
    }
  }, [user, registeredStudent, navigate, track]);

  const persist = (next: StudentApplication) => {
    const status: StudentApplication["status"] =
      next.submittedAt ? "Submitted"
      : (next.profile.fullName || next.contact.phone || next.schoolIds.length > 0) ? "In Progress"
      : "Draft";
    const merged = { ...next, status, applicationType: track, studentId: registeredStudent?.id ?? next.studentId };
    setApp(merged);
    saveApplication(merged);
  };

  const goto = (s: number) => {
    const clamped = Math.max(0, Math.min(STEPS.length - 1, s));
    setStep(clamped);
    persist({ ...app, currentStep: clamped });
  };

  if (!user) return null;

  const primarySchool = app.schoolIds[0] ? getSchool(app.schoolIds[0]) : null;
  const progress = computeApplicationProgress(app);
  const valid = canAdvance(step, app);
  const trackLabel = track === "Interview" ? "Interview" : "Final Year";

  if (submitted) {
    const primary = app.schoolIds[0] ? getSchool(app.schoolIds[0]) : null;
    return (
      <DashboardShell title="EduLink" subtitle="Student Portal" items={NAV}>
        <div className="mx-auto max-w-xl rounded-xl border bg-card p-10 text-center shadow-[var(--shadow-elevated)]">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/15 text-success">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Application submitted!</h1>
          <p className="mt-2 text-muted-foreground">
            Your application to <span className="font-semibold text-foreground">{primary?.name ?? "your selected schools"}</span> has been received.
            You'll be notified via SMS and email as schools process their selections.
          </p>
          <Link to="/student" className="mt-6 inline-flex h-11 items-center rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Back to Dashboard</Link>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="EduLink" subtitle="Student Portal" items={NAV}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Complete your application</h1>
            <p className="mt-1 text-sm text-muted-foreground">Progress is saved automatically as you type.</p>
          </div>
          {primarySchool && (
            <div className="rounded-md border bg-card px-4 py-2 text-sm">
              <div className="text-xs text-muted-foreground">Applying to</div>
              <div className="font-semibold text-foreground">{primarySchool.name}</div>
            </div>
          )}
        </div>

        {/* Progress bar */}
        <div className="rounded-xl border bg-card p-5 shadow-[var(--shadow-card)]">
          <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
            <span>Overall completion</span><span className="font-medium text-foreground">{progress}%</span>
          </div>
          <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>
          <Stepper steps={STEPS} current={step} />
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-[var(--shadow-card)]">
          {step === 0 && <PersonalStep app={app} onChange={persist} />}
          {step === 1 && <ContactStep app={app} onChange={persist} />}
          {step === 2 && <GuardianStep app={app} onChange={persist} />}
          {step === 3 && <UploadStep app={app} onChange={persist} field="resultsDoc" title="Upload results document" hint="Latest school report or JC results (PDF, JPG, PNG)." />}
          {step === 4 && <UploadStep app={app} onChange={persist} field="idDoc" title="Upload ID / Passport" hint="National ID or passport bio page (PDF, JPG, PNG)." />}
          {step === 5 && <ReviewStep app={app} onChange={persist} trackLabel={trackLabel} />}

          <div className="mt-8 flex items-center justify-between border-t pt-6">
            <button
              onClick={() => goto(step - 1)}
              disabled={step === 0}
              className="inline-flex h-10 items-center rounded-md border px-5 text-sm font-medium text-foreground hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
            >Back</button>
            {step < STEPS.length - 1 ? (
              <button
                onClick={() => goto(step + 1)}
                disabled={!valid}
                className="inline-flex h-10 items-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >Save & Continue</button>
            ) : (
              <button
                onClick={() => {
                  const submittedAt = new Date().toISOString();
                  persist({ ...app, submittedAt, status: "Submitted" });
                  setSubmitted(true);
                }}
                disabled={app.schoolIds.length === 0 || progress < 85}
                className="inline-flex h-10 items-center rounded-md bg-success px-5 text-sm font-semibold text-success-foreground hover:opacity-90 disabled:opacity-50"
              >Submit {trackLabel} Application</button>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

function canAdvance(step: number, app: StudentApplication): boolean {
  if (step === 0) return !!(app.profile.fullName && app.profile.idNumber && app.profile.dob && app.profile.gender);
  if (step === 1) return !!(app.contact.phone && app.contact.email && app.contact.address && app.contact.city);
  if (step === 2) return !!(app.guardian.name && app.guardian.relationship && app.guardian.phone);
  if (step === 3) return !!app.profile.resultsDoc;
  if (step === 4) return !!app.profile.idDoc;
  return true;
}

// =================== STEPS ===================

function PersonalStep({ app, onChange }: { app: StudentApplication; onChange: (a: StudentApplication) => void }) {
  const set = (k: keyof StudentApplication["profile"], v: string) =>
    onChange({ ...app, profile: { ...app.profile, [k]: v } });
  return (
    <div className="space-y-5">
      <Header title="Personal details" desc="Tell us about yourself." />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" required>
          <TextInput value={app.profile.fullName} onChange={(v) => set("fullName", v)} />
        </Field>
        <Field label="National ID number" required>
          <TextInput value={app.profile.idNumber} onChange={(v) => set("idNumber", v)} placeholder="9912123456789" />
        </Field>
        <Field label="Date of birth" required>
          <input type="date" value={app.profile.dob} onChange={(e) => set("dob", e.target.value)} className={inputCls} />
        </Field>
        <Field label="Gender" required>
          <select value={app.profile.gender} onChange={(e) => set("gender", e.target.value)} className={inputCls}>
            <option value="">Select…</option>
            <option>Female</option><option>Male</option><option>Other</option>
          </select>
        </Field>
        <Field label="Region of residence">
          <select value={app.profile.region} onChange={(e) => set("region", e.target.value)} className={inputCls}>
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </Field>
      </div>
    </div>
  );
}

function ContactStep({ app, onChange }: { app: StudentApplication; onChange: (a: StudentApplication) => void }) {
  const set = (k: keyof StudentApplication["contact"], v: string) =>
    onChange({ ...app, contact: { ...app.contact, [k]: v } });
  return (
    <div className="space-y-5">
      <Header title="Contact details" desc="How can schools reach you?" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone number" required><TextInput value={app.contact.phone} onChange={(v) => set("phone", v)} placeholder="+268 7612 3456" /></Field>
        <Field label="Email" required><TextInput value={app.contact.email} onChange={(v) => set("email", v)} placeholder="you@example.com" /></Field>
        <Field label="Home address" required><TextInput value={app.contact.address} onChange={(v) => set("address", v)} /></Field>
        <Field label="City / Town" required><TextInput value={app.contact.city} onChange={(v) => set("city", v)} /></Field>
      </div>
    </div>
  );
}

function GuardianStep({ app, onChange }: { app: StudentApplication; onChange: (a: StudentApplication) => void }) {
  const set = (k: keyof StudentApplication["guardian"], v: string) =>
    onChange({ ...app, guardian: { ...app.guardian, [k]: v } });
  return (
    <div className="space-y-5">
      <Header title="Parent or guardian information" desc="Your primary contact at home." />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" required><TextInput value={app.guardian.name} onChange={(v) => set("name", v)} /></Field>
        <Field label="Relationship" required>
          <select value={app.guardian.relationship} onChange={(e) => set("relationship", e.target.value)} className={inputCls}>
            <option value="">Select…</option>
            <option>Mother</option><option>Father</option><option>Guardian</option><option>Other</option>
          </select>
        </Field>
        <Field label="Phone number" required><TextInput value={app.guardian.phone} onChange={(v) => set("phone", v)} /></Field>
        <Field label="Email"><TextInput value={app.guardian.email} onChange={(v) => set("email", v)} /></Field>
        <Field label="Occupation"><TextInput value={app.guardian.occupation} onChange={(v) => set("occupation", v)} /></Field>
      </div>
    </div>
  );
}

function UploadStep({
  app, onChange, field, title, hint,
}: {
  app: StudentApplication;
  onChange: (a: StudentApplication) => void;
  field: "resultsDoc" | "idDoc";
  title: string;
  hint: string;
}) {
  const value = app.profile[field];
  const [dragOver, setDragOver] = useState(false);
  const set = (v: string) => onChange({ ...app, profile: { ...app.profile, [field]: v } });

  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) set(f.name);
  };

  return (
    <div className="space-y-5">
      <Header title={title} desc={hint} />
      <label
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          dragOver ? "border-primary bg-primary/5" : "border-input bg-background hover:bg-secondary/40"
        }`}
      >
        <Upload className="h-8 w-8 text-accent" />
        <div className="text-sm font-medium text-foreground">Drag & drop your file here</div>
        <div className="text-xs text-muted-foreground">or click to browse — PDF, JPG, PNG up to 10MB</div>
        <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => set(e.target.files?.[0]?.name || "")} />
      </label>

      {value && (
        <div className="flex items-center justify-between rounded-md border bg-background p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-success/15 text-success">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-medium text-foreground">{value}</div>
              <div className="text-xs text-success">Uploaded successfully · mock preview</div>
            </div>
          </div>
          <button onClick={() => set("")} className="rounded-md border p-2 text-destructive hover:bg-destructive/10" aria-label="Remove">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function ReviewStep({ app, onChange, trackLabel }: { app: StudentApplication; onChange: (a: StudentApplication) => void; trackLabel: string }) {
  const move = (i: number, dir: -1 | 1) => {
    const next = [...app.schoolIds];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange({ ...app, schoolIds: next });
  };
  const remove = (id: string) => onChange({ ...app, schoolIds: app.schoolIds.filter((x) => x !== id) });

  return (
    <div className="space-y-5">
      <Header title="Review & submit" desc="Double-check everything below, then submit." />
      <div className="grid gap-5 sm:grid-cols-2">
        <Card title="Personal">
          <KV k="Name" v={app.profile.fullName} />
          <KV k="ID" v={app.profile.idNumber} />
          <KV k="DOB" v={app.profile.dob} />
          <KV k="Gender" v={app.profile.gender} />
          <KV k="Region" v={app.profile.region} />
        </Card>
        <Card title="Contact">
          <KV k="Phone" v={app.contact.phone} />
          <KV k="Email" v={app.contact.email} />
          <KV k="Address" v={app.contact.address} />
          <KV k="City" v={app.contact.city} />
        </Card>
        <Card title="Guardian">
          <KV k="Name" v={app.guardian.name} />
          <KV k="Relationship" v={app.guardian.relationship} />
          <KV k="Phone" v={app.guardian.phone} />
          <KV k="Email" v={app.guardian.email || "—"} />
        </Card>
        <Card title="Documents">
          <KV k="Results" v={app.profile.resultsDoc || "Missing"} />
          <KV k="ID / Passport" v={app.profile.idDoc || "Missing"} />
          <KV k="Application type" v={trackLabel} />
        </Card>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">School preferences</h3>
          <Link to="/schools" className="text-xs font-medium text-primary hover:underline">+ Add another school</Link>
        </div>
        {app.schoolIds.length === 0 ? (
          <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            No schools attached. <Link to="/schools" className="text-primary hover:underline">Browse schools</Link> and click Apply.
          </div>
        ) : (
          <ol className="space-y-2">
            {app.schoolIds.map((id, i) => {
              const s = getSchool(id);
              if (!s) return null;
              return (
                <li key={id} className="flex items-center justify-between gap-3 rounded-md border bg-background p-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
                    <div>
                      <div className="font-medium text-foreground">{s.name}</div>
                      <div className="text-xs text-muted-foreground">{s.region} • E {s.fees.toLocaleString()}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => move(i, -1)} disabled={i === 0} className="rounded-md border p-2 hover:bg-secondary disabled:opacity-40"><ArrowUp className="h-4 w-4" /></button>
                    <button onClick={() => move(i, 1)} disabled={i === app.schoolIds.length - 1} className="rounded-md border p-2 hover:bg-secondary disabled:opacity-40"><ArrowDown className="h-4 w-4" /></button>
                    <button onClick={() => remove(id)} className="rounded-md border p-2 text-destructive hover:bg-destructive/10"><X className="h-4 w-4" /></button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="rounded-md border border-accent/30 bg-accent/5 p-4 text-sm text-foreground">
        By submitting, you confirm the information above is accurate. The Ministry of Education and Training will process your application.
      </div>
    </div>
  );
}

// =================== Primitives ===================

const inputCls = "h-11 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

function TextInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputCls} />;
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">
        {label}{required && <span className="ml-0.5 text-destructive">*</span>}
      </span>
      {children}
    </label>
  );
}

function Header({ title, desc }: { title: string; desc: string }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border bg-background p-4">
      <div className="mb-2 text-sm font-semibold text-foreground">{title}</div>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}
function KV({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-3 text-sm"><span className="text-muted-foreground">{k}</span><span className="truncate font-medium text-foreground">{v || "—"}</span></div>;
}
