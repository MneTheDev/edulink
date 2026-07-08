import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, useRef, type DragEvent } from "react";
import { DashboardShell, type NavItem } from "@/components/Sidebar";
import {
  useAuth,
  getRegisteredStudent,
  loadApplication,
  saveApplication,
  emptyApplication,
  type StudentApplication,
} from "@/lib/auth";
import { REGIONS } from "@/lib/mock-data";
import {
  LayoutDashboard, FileEdit, School as SchoolIcon,
  User, Users, FileText, Upload, CheckCircle2,
  X, ArrowRight, AlertCircle, ChevronDown, ChevronUp,
  Phone, Mail, MapPin, Calendar, Briefcase, Hash,
  Image as ImageIcon, FileBadge,
} from "lucide-react";

export const Route = createFileRoute("/student/apply/details")({
  component: ApplicationDetailsPage,
});

const NAV: NavItem[] = [
  { label: "Dashboard",      to: "/student",       icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "My Application", to: "/student/apply", icon: <FileEdit         className="h-4 w-4" /> },
  { label: "Browse Schools", to: "/schools",        icon: <SchoolIcon       className="h-4 w-4" /> },
];

// ─── tiny helpers ──────────────────────────────────────────────────────────────
const inputCls =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm " +
  "placeholder:text-muted-foreground/60 focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-ring/50 transition-shadow";

const selectCls = inputCls + " cursor-pointer appearance-none";

function Field({
  label, required, hint, error, children,
}: {
  label: string; required?: boolean; hint?: string; error?: string; children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}{required && <span className="ml-0.5 text-destructive">*</span>}
      </span>
      {children}
      {hint  && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="flex items-center gap-1 text-xs text-destructive"><AlertCircle className="h-3 w-3" />{error}</p>}
    </label>
  );
}

function TextInput({
  value, onChange, placeholder, type = "text", icon,
}: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="relative">
      {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60">{icon}</span>}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputCls + (icon ? " pl-9" : "")}
      />
    </div>
  );
}

function SectionCard({
  icon, title, subtitle, badge, children, defaultOpen = true,
}: {
  icon: React.ReactNode; title: string; subtitle: string; badge?: string;
  children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-[var(--shadow-card)]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-4 px-6 py-5 text-left hover:bg-secondary/30 transition-colors"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-foreground">{title}</h2>
            {badge && (
              <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success">
                {badge}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>
      {open && <div className="border-t px-6 py-6">{children}</div>}
    </div>
  );
}

// ─── Upload zone ───────────────────────────────────────────────────────────────
interface UploadZoneProps {
  label: string;
  hint: string;
  value: string;
  onChange: (name: string, dataUrl?: string) => void;
  icon: React.ReactNode;
  previewDataUrl?: string;
}

function UploadZone({ label, hint, value, onChange, icon, previewDataUrl }: UploadZoneProps) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/jpg"];
    if (!allowed.includes(file.type)) return;
    if (file.size > 10 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = (e) => onChange(file.name, e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault(); setDrag(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const isPdf = value.endsWith(".pdf");
  const isImage = previewDataUrl?.startsWith("data:image");

  if (value) {
    return (
      <div className="rounded-xl border bg-background overflow-hidden">
        {isImage && previewDataUrl && (
          <div className="relative bg-secondary/30 flex items-center justify-center" style={{ height: 140 }}>
            <img src={previewDataUrl} alt="preview" className="max-h-full max-w-full object-contain" />
          </div>
        )}
        {isPdf && (
          <div className="flex items-center justify-center bg-red-50 dark:bg-red-950/20" style={{ height: 80 }}>
            <FileBadge className="h-10 w-10 text-red-500" />
          </div>
        )}
        <div className="flex items-center justify-between p-4 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-success/15 text-success">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">{value}</p>
              <p className="text-xs text-success">Ready to submit</p>
            </div>
          </div>
          <button
            onClick={() => onChange("", undefined)}
            className="shrink-0 rounded-md border p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
            aria-label="Remove file"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-all ${
        drag
          ? "border-primary bg-primary/5 scale-[1.01]"
          : "border-input bg-background hover:border-primary/50 hover:bg-secondary/30"
      }`}
    >
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </div>
      <p className="text-sm font-medium text-foreground">{label}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      <span className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary/10 px-4 py-2 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors">
        <Upload className="h-3 w-3" /> Browse files
      </span>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,image/jpeg,image/png"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  );
}

// ─── Validation ────────────────────────────────────────────────────────────────
type Errors = Partial<Record<string, string>>;

function validate(app: StudentApplication): Errors {
  const e: Errors = {};
  if (!app.profile.fullName.trim())   e.fullName   = "Full name is required";
  if (!app.profile.idNumber.trim())   e.idNumber   = "National ID is required";
  if (!app.profile.dob)               e.dob        = "Date of birth is required";
  if (!app.profile.gender)            e.gender     = "Please select a gender";
  if (!app.contact.phone.trim())      e.phone      = "Phone number is required";
  if (!app.contact.email.trim())      e.email      = "Email address is required";
  else if (!/\S+@\S+\.\S+/.test(app.contact.email)) e.email = "Enter a valid email";
  if (!app.contact.address.trim())    e.address    = "Home address is required";
  if (!app.contact.city.trim())       e.city       = "City / town is required";
  if (!app.guardian.name.trim())      e.guardianName = "Guardian name is required";
  if (!app.guardian.relationship)     e.relationship = "Please select a relationship";
  if (!app.guardian.phone.trim())     e.guardianPhone = "Guardian phone is required";
  if (!app.profile.resultsDoc)        e.resultsDoc = "Please upload your results document";
  if (!app.profile.idDoc)             e.idDoc      = "Please upload your proof of existence / ID";
  return e;
}

// ─── Main page ─────────────────────────────────────────────────────────────────
export default function ApplicationDetailsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [app, setApp] = useState<StudentApplication>(emptyApplication());
  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState(false);
  const [previews, setPreviews] = useState<{ results?: string; id?: string }>({});

  // Pre-fill from existing draft or user name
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
    const existing = loadApplication();
    if (existing) {
      setApp(existing.studentId ? existing : { ...existing, studentId: registeredStudent.id });
    } else {
      setApp((a) => ({ ...a, studentId: registeredStudent.id, profile: { ...a.profile, fullName: user.name } }));
    }
  }, [user, navigate]);

  if (!user) return null;

  // Persist on every change
  const persist = (next: StudentApplication) => {
    const status: StudentApplication["status"] =
      next.submittedAt ? "Submitted"
      : (next.profile.fullName || next.contact.phone || next.guardian.name)
        ? "In Progress"
        : "Draft";
    const merged = { ...next, status };
    setApp(merged);
    saveApplication(merged);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  // Field setters
  const setProfile  = (k: keyof StudentApplication["profile"],  v: string) =>
    persist({ ...app, profile:  { ...app.profile,  [k]: v } });
  const setContact  = (k: keyof StudentApplication["contact"],  v: string) =>
    persist({ ...app, contact:  { ...app.contact,  [k]: v } });
  const setGuardian = (k: keyof StudentApplication["guardian"], v: string) =>
    persist({ ...app, guardian: { ...app.guardian, [k]: v } });

  const setDoc = (
    field: "resultsDoc" | "idDoc",
    previewKey: "results" | "id",
    name: string,
    dataUrl?: string,
  ) => {
    setPreviews((p) => ({ ...p, [previewKey]: dataUrl }));
    setProfile(field, name);
  };

  // Completion badges
  const profileDone  = !!(app.profile.fullName && app.profile.idNumber && app.profile.dob && app.profile.gender);
  const contactDone  = !!(app.contact.phone && app.contact.email && app.contact.address && app.contact.city);
  const guardianDone = !!(app.guardian.name && app.guardian.relationship && app.guardian.phone);
  const docsDone     = !!(app.profile.resultsDoc && app.profile.idDoc);

  const handleContinue = () => {
    const e = validate(app);
    setErrors(e);
    if (Object.keys(e).length === 0) {
      // Mark as In Progress with step advanced
      persist({ ...app, currentStep: Math.max(app.currentStep, 5) });
      navigate({ to: "/student/apply" });
    } else {
      // Scroll to first error
      document.querySelector("[data-error]")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const completedSections = [profileDone, contactDone, guardianDone, docsDone].filter(Boolean).length;

  return (
    <DashboardShell title="EduLink" subtitle="Student Portal" items={NAV}>
      <div className="mx-auto max-w-3xl space-y-6">

        {/* ── Header ── */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Complete your application
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Fill in your details below. Progress is saved automatically.
            </p>
          </div>
          {saved && (
            <span className="flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1.5 text-xs font-medium text-success">
              <CheckCircle2 className="h-3.5 w-3.5" /> Saved
            </span>
          )}
        </div>

        {/* ── Progress bar ── */}
        <div className="rounded-xl border bg-card p-5 shadow-[var(--shadow-card)]">
          <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>{completedSections} of 4 sections completed</span>
            <span className="font-semibold text-foreground">{Math.round(completedSections / 4 * 100)}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${Math.round(completedSections / 4 * 100)}%` }}
            />
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {[
              { label: "Student", done: profileDone },
              { label: "Contact", done: contactDone },
              { label: "Guardian", done: guardianDone },
              { label: "Documents", done: docsDone },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-1.5 text-xs">
                <div className={`h-2 w-2 rounded-full ${s.done ? "bg-success" : "bg-border"}`} />
                <span className={s.done ? "text-foreground font-medium" : "text-muted-foreground"}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════
            SECTION 1 — STUDENT PERSONAL DETAILS
        ══════════════════════════════════════════════════ */}
        <SectionCard
          icon={<User className="h-5 w-5" />}
          title="Student Personal Details"
          subtitle="Your full name, date of birth, and national ID"
          badge={profileDone ? "Complete" : undefined}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Full name" required error={errors.fullName}>
                <TextInput
                  value={app.profile.fullName}
                  onChange={(v) => { setProfile("fullName", v); setErrors((e) => ({ ...e, fullName: undefined })); }}
                  placeholder="e.g. Nomvula Dlamini"
                  icon={<User className="h-4 w-4" />}
                />
              </Field>
            </div>

            <Field label="National ID number" required error={errors.idNumber}
              hint="13-digit Eswatini ID e.g. 9912123456789">
              <TextInput
                value={app.profile.idNumber}
                onChange={(v) => { setProfile("idNumber", v); setErrors((e) => ({ ...e, idNumber: undefined })); }}
                placeholder="9912123456789"
                icon={<Hash className="h-4 w-4" />}
              />
            </Field>

            <Field label="Date of birth" required error={errors.dob}>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                <input
                  type="date"
                  value={app.profile.dob}
                  onChange={(e) => { setProfile("dob", e.target.value); setErrors((e2) => ({ ...e2, dob: undefined })); }}
                  className={inputCls + " pl-9"}
                />
              </div>
            </Field>

            <Field label="Gender" required error={errors.gender}>
              <div className="relative">
                <select
                  value={app.profile.gender}
                  onChange={(e) => { setProfile("gender", e.target.value); setErrors((er) => ({ ...er, gender: undefined })); }}
                  className={selectCls}
                >
                  <option value="">Select gender…</option>
                  <option>Female</option>
                  <option>Male</option>
                  <option>Other</option>
                  <option>Prefer not to say</option>
                </select>
              </div>
            </Field>

            <Field label="Region of residence">
              <select
                value={app.profile.region}
                onChange={(e) => setProfile("region", e.target.value)}
                className={selectCls}
              >
                {REGIONS.map((r) => <option key={r}>{r}</option>)}
              </select>
            </Field>

            <Field label="Primary school attended" hint="Your Grade 7 school">
              <TextInput
                value={(app.profile as any).primarySchool ?? ""}
                onChange={(v) => persist({ ...app, profile: { ...app.profile, primarySchool: v } as any })}
                placeholder="e.g. Mbabane Primary"
                icon={<SchoolIcon className="h-4 w-4" />}
              />
            </Field>
          </div>
        </SectionCard>

        {/* ══════════════════════════════════════════════════
            SECTION 2 — STUDENT CONTACT DETAILS
        ══════════════════════════════════════════════════ */}
        <SectionCard
          icon={<Phone className="h-5 w-5" />}
          title="Student Contact Details"
          subtitle="Phone, email and residential address"
          badge={contactDone ? "Complete" : undefined}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Phone number" required error={errors.phone} hint="Include country code e.g. +268 7612 3456">
              <TextInput
                value={app.contact.phone}
                onChange={(v) => { setContact("phone", v); setErrors((e) => ({ ...e, phone: undefined })); }}
                placeholder="+268 7612 3456"
                type="tel"
                icon={<Phone className="h-4 w-4" />}
              />
            </Field>

            <Field label="Email address" required error={errors.email}>
              <TextInput
                value={app.contact.email}
                onChange={(v) => { setContact("email", v); setErrors((e) => ({ ...e, email: undefined })); }}
                placeholder="you@example.com"
                type="email"
                icon={<Mail className="h-4 w-4" />}
              />
            </Field>

            <div className="sm:col-span-2">
              <Field label="Home address" required error={errors.address}>
                <TextInput
                  value={app.contact.address}
                  onChange={(v) => { setContact("address", v); setErrors((e) => ({ ...e, address: undefined })); }}
                  placeholder="e.g. Plot 42, Mbabane"
                  icon={<MapPin className="h-4 w-4" />}
                />
              </Field>
            </div>

            <Field label="City / Town" required error={errors.city}>
              <TextInput
                value={app.contact.city}
                onChange={(v) => { setContact("city", v); setErrors((e) => ({ ...e, city: undefined })); }}
                placeholder="e.g. Mbabane"
                icon={<MapPin className="h-4 w-4" />}
              />
            </Field>
          </div>
        </SectionCard>

        {/* ══════════════════════════════════════════════════
            SECTION 3 — PARENT / GUARDIAN DETAILS
        ══════════════════════════════════════════════════ */}
        <SectionCard
          icon={<Users className="h-5 w-5" />}
          title="Parent / Guardian Details"
          subtitle="Your parent or primary guardian contact information"
          badge={guardianDone ? "Complete" : undefined}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Guardian full name" required error={errors.guardianName}>
                <TextInput
                  value={app.guardian.name}
                  onChange={(v) => { setGuardian("name", v); setErrors((e) => ({ ...e, guardianName: undefined })); }}
                  placeholder="e.g. Sibusiso Dlamini"
                  icon={<User className="h-4 w-4" />}
                />
              </Field>
            </div>

            <Field label="Relationship to student" required error={errors.relationship}>
              <select
                value={app.guardian.relationship}
                onChange={(e) => { setGuardian("relationship", e.target.value); setErrors((er) => ({ ...er, relationship: undefined })); }}
                className={selectCls}
              >
                <option value="">Select relationship…</option>
                <option>Mother</option>
                <option>Father</option>
                <option>Guardian</option>
                <option>Grandparent</option>
                <option>Aunt / Uncle</option>
                <option>Other</option>
              </select>
            </Field>

            <Field label="Guardian phone number" required error={errors.guardianPhone}>
              <TextInput
                value={app.guardian.phone}
                onChange={(v) => { setGuardian("phone", v); setErrors((e) => ({ ...e, guardianPhone: undefined })); }}
                placeholder="+268 7600 0000"
                type="tel"
                icon={<Phone className="h-4 w-4" />}
              />
            </Field>

            <Field label="Guardian email address" hint="Optional — for important notifications">
              <TextInput
                value={app.guardian.email}
                onChange={(v) => setGuardian("email", v)}
                placeholder="guardian@example.com"
                type="email"
                icon={<Mail className="h-4 w-4" />}
              />
            </Field>

            <Field label="Occupation" hint="Optional">
              <TextInput
                value={app.guardian.occupation}
                onChange={(v) => setGuardian("occupation", v)}
                placeholder="e.g. Teacher, Nurse, Farmer"
                icon={<Briefcase className="h-4 w-4" />}
              />
            </Field>

            <Field label="Guardian national ID" hint="Optional">
              <TextInput
                value={(app.guardian as any).idNumber ?? ""}
                onChange={(v) => persist({ ...app, guardian: { ...app.guardian, idNumber: v } as any })}
                placeholder="9901234567890"
                icon={<Hash className="h-4 w-4" />}
              />
            </Field>
          </div>
        </SectionCard>

        {/* ══════════════════════════════════════════════════
            SECTION 4 — DOCUMENT UPLOADS
        ══════════════════════════════════════════════════ */}
        <SectionCard
          icon={<FileText className="h-5 w-5" />}
          title="Supporting Documents"
          subtitle="Upload your school results and proof of existence"
          badge={docsDone ? "Complete" : undefined}
        >
          <div className="space-y-6">
            {/* Proof of existence / ID */}
            <div data-error={errors.idDoc ? "" : undefined}>
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Proof of Existence <span className="text-destructive">*</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Upload your national ID, birth certificate, or passport bio page
                  </p>
                </div>
                <span className="shrink-0 rounded-full border bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">
                  PDF · JPG · PNG · max 10 MB
                </span>
              </div>
              <UploadZone
                label="Drag & drop your ID / birth certificate"
                hint="National ID, birth certificate, or passport bio page"
                value={app.profile.idDoc}
                onChange={(name, dataUrl) => {
                  setDoc("idDoc", "id", name, dataUrl);
                  setErrors((e) => ({ ...e, idDoc: undefined }));
                }}
                icon={<FileBadge className="h-6 w-6" />}
                previewDataUrl={previews.id}
              />
              {errors.idDoc && (
                <p className="mt-2 flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" /> {errors.idDoc}
                </p>
              )}
            </div>

            <div className="h-px bg-border" />

            {/* School results */}
            <div data-error={errors.resultsDoc ? "" : undefined}>
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Academic Results <span className="text-destructive">*</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Upload your latest school report, Grade 7 or JC results
                  </p>
                </div>
                <span className="shrink-0 rounded-full border bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">
                  PDF · JPG · PNG · max 10 MB
                </span>
              </div>
              <UploadZone
                label="Drag & drop your results document"
                hint="Latest school report, Grade 7 results, or JC certificate"
                value={app.profile.resultsDoc}
                onChange={(name, dataUrl) => {
                  setDoc("resultsDoc", "results", name, dataUrl);
                  setErrors((e) => ({ ...e, resultsDoc: undefined }));
                }}
                icon={<ImageIcon className="h-6 w-6" />}
                previewDataUrl={previews.results}
              />
              {errors.resultsDoc && (
                <p className="mt-2 flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" /> {errors.resultsDoc}
                </p>
              )}
            </div>

            {/* Info callout */}
            <div className="flex gap-3 rounded-lg border border-accent/30 bg-accent/5 p-4 text-sm">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <p className="text-muted-foreground leading-relaxed">
                Documents are stored securely and only shared with schools you apply to.
                Files must be clear and legible. Unreadable documents may delay your application.
              </p>
            </div>
          </div>
        </SectionCard>

        {/* ── Validation summary ── */}
        {Object.keys(errors).length > 0 && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="h-4 w-4 text-destructive" />
              <p className="text-sm font-semibold text-destructive">Please fix the following before continuing:</p>
            </div>
            <ul className="space-y-1 ml-6">
              {Object.values(errors).filter(Boolean).map((msg, i) => (
                <li key={i} className="text-xs text-destructive list-disc">{msg}</li>
              ))}
            </ul>
          </div>
        )}

        {/* ── Footer actions ── */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5 shadow-[var(--shadow-card)]">
          <Link
            to="/student"
            className="inline-flex h-10 items-center gap-2 rounded-md border px-5 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
          >
            ← Back to Dashboard
          </Link>

          <div className="flex items-center gap-3">
            <button
              onClick={() => { persist(app); setSaved(true); setTimeout(() => setSaved(false), 2000); }}
              className="inline-flex h-10 items-center gap-2 rounded-md border px-5 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
            >
              Save Draft
            </button>
            <button
              onClick={handleContinue}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Save & Continue to Review <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

      </div>
    </DashboardShell>
  );
}
