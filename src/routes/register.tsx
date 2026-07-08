import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, type DragEvent } from "react";
import { Navbar } from "@/components/Navbar";
import { useAuth, registerStudentProfile, loadStudentProfileByEmail } from "@/lib/auth";
import { ClipboardList, ShieldCheck, Upload, Camera } from "lucide-react";

export const Route = createFileRoute("/register")({
  component: RegisterPage,
});

const GRADES = ["Grade 8", "Grade 9", "Grade 10", "Grade 11", "Grade 12"];

function RegisterPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [pin, setPin] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [currentSchool, setCurrentSchool] = useState("");
  const [gradeLevel, setGradeLevel] = useState(GRADES[0]);
  const [midtermReportUrl, setMidtermReportUrl] = useState("");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (user?.role === "student") {
      const existing = loadStudentProfileByEmail(user.email);
      if (existing) {
        navigate({ to: "/student" });
      }
    }
  }, [user, navigate]);

  const validateStepOne = () => {
    if (!fullName.trim() || !nationalId.trim() || !pin.trim() || !phoneNumber.trim() || !email.trim() || !currentSchool.trim() || !gradeLevel.trim()) {
      setError("Please complete all required fields before continuing.");
      return false;
    }
    if (pin.length < 4) {
      setError("Your PIN must be at least 4 digits.");
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError("Enter a valid email address.");
      return false;
    }
    setError("");
    return true;
  };

  const handleNext = () => {
    if (validateStepOne()) setStep(2);
  };

  const handleFileUpload = async (file: File | undefined, setter: (url: string) => void) => {
    if (!file) return;
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/jpg"];
    if (!allowed.includes(file.type)) {
      setError("Only PDF or image uploads are supported.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError("File must be under 12MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setter(reader.result as string);
      setError("");
    };
    reader.readAsDataURL(file);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!midtermReportUrl) {
      setError("Please upload your midterm report to complete registration.");
      return;
    }
    try {
      const student = registerStudentProfile({
        fullName: fullName.trim(),
        nationalId: nationalId.trim(),
        pin: pin.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email.trim().toLowerCase(),
        currentSchool: currentSchool.trim(),
        gradeLevel,
        midtermReportUrl,
        profilePhotoUrl: profilePhotoUrl || undefined,
      });
      login(student.email, "student", student.fullName);
      setSuccess("Student profile created. You are now verified to apply.");
      navigate({ to: "/student" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to register student profile.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-3xl rounded-xl border bg-card p-8 shadow-[var(--shadow-elevated)]">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Student registration</h1>
              <p className="mt-1 text-sm text-muted-foreground">Create your national student profile before applying.</p>
            </div>
            <span className="rounded-full bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">Government identity layer</span>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3 text-sm text-muted-foreground">
            <div className={step === 1 ? "font-semibold text-foreground" : ""}>1. Identity</div>
            <div className={step === 2 ? "font-semibold text-foreground" : ""}>2. Documents</div>
          </div>

          <form onSubmit={submit} className="space-y-6">
            {error ? <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div> : null}
            {success ? <div className="rounded-md border border-success/50 bg-success/10 px-4 py-3 text-sm text-success">{success}</div> : null}

            {step === 1 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" required>
                  <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Sipho Dlamini" className={inputCls} />
                </Field>
                <Field label="National ID number" required>
                  <input value={nationalId} onChange={(e) => setNationalId(e.target.value)} placeholder="1234567890123" className={inputCls} />
                </Field>
                <Field label="PIN code" required>
                  <input type="password" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="4+ digits" className={inputCls} />
                </Field>
                <Field label="Phone number" required>
                  <input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="+268 76 123 4567" className={inputCls} />
                </Field>
                <Field label="Email address" required>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputCls} />
                </Field>
                <Field label="Current / primary school" required>
                  <input value={currentSchool} onChange={(e) => setCurrentSchool(e.target.value)} placeholder="e.g. Lomahasha High" className={inputCls} />
                </Field>
                <Field label="Grade level" required>
                  <select value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)} className={inputCls}>
                    {GRADES.map((grade) => <option key={grade} value={grade}>{grade}</option>)}
                  </select>
                </Field>
              </div>
            ) : (
              <div className="space-y-6">
                <UploadField
                  label="Midterm / latest report"
                  hint="Required for registration verification. PDF or image is accepted."
                  value={midtermReportUrl}
                  onChange={(value) => setMidtermReportUrl(value)}
                  icon={<ClipboardList className="h-5 w-5" />}
                />
                <UploadField
                  label="Optional profile photo"
                  hint="Upload a headshot if available. JPG or PNG only."
                  value={profilePhotoUrl}
                  onChange={(value) => setProfilePhotoUrl(value)}
                  icon={<Camera className="h-5 w-5" />}
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              {step > 1 ? (
                <button type="button" onClick={() => setStep(1)} className="inline-flex h-11 items-center justify-center rounded-md border px-5 text-sm font-medium text-foreground hover:bg-secondary">
                  Back
                </button>
              ) : <div />}
              {step === 1 ? (
                <button type="button" onClick={handleNext} className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
                  Continue to documents
                </button>
              ) : (
                <button type="submit" className="inline-flex h-11 items-center justify-center rounded-md bg-success px-5 text-sm font-semibold text-success-foreground hover:bg-success/90">
                  Create Student Profile
                </button>
              )}
            </div>
          </form>

          <p className="mt-6 text-sm text-muted-foreground">
            Already registered? <Link to="/login" className="font-medium text-primary hover:underline">Sign in instead</Link>.
          </p>
        </div>
      </main>
    </div>
  );
}

const inputCls = "h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring";

function UploadField({ label, hint, value, onChange, icon }: { label: string; hint: string; value: string; onChange: (value: string) => void; icon: React.ReactNode }) {
  const [dragOver, setDragOver] = useState(false);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/jpg"];
    if (!allowed.includes(file.type)) return;
    if (file.size > 12 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
  };

  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      className={`group block rounded-xl border-2 border-dashed p-6 transition-colors ${dragOver ? "border-primary bg-primary/10" : "border-input bg-background hover:border-primary/50"}`}>
      <div className="flex items-center gap-3 text-sm font-medium text-foreground">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">{icon}</span>
        <div>
          <div>{label}</div>
          <div className="text-xs text-muted-foreground">{hint}</div>
        </div>
      </div>
      <input type="file" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} accept=".pdf,image/jpeg,image/png" />
      {value ? (
        <div className="mt-4 rounded-md bg-secondary/20 p-3 text-sm text-foreground">Uploaded file ready for registration.</div>
      ) : (
        <div className="mt-4 text-sm text-muted-foreground">Drag files here or click to browse.</div>
      )}
    </label>
  );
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
