import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth, type Role } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { GraduationCap, Building2, Landmark } from "lucide-react";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("student");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    const u = login(email, role);
    const dest = u.role === "student"
      ? u.studentId ? "/student" : "/register"
      : u.role === "school_admin" ? "/school-admin"
      : "/gov-admin";
    navigate({ to: dest });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-xl border bg-card p-8 shadow-[var(--shadow-elevated)]">
          <h1 className="text-2xl font-bold text-foreground">Welcome back</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sign in to your EduLink account.</p>

          <div className="mt-6">
            <div className="mb-1.5 text-xs font-medium text-muted-foreground">I am a</div>
            <div className="grid grid-cols-3 gap-2">
              <RoleBtn icon={<GraduationCap className="h-4 w-4" />} label="Student" active={role === "student"} onClick={() => setRole("student")} />
              <RoleBtn icon={<Building2 className="h-4 w-4" />} label="School" active={role === "school_admin"} onClick={() => setRole("school_admin")} />
              <RoleBtn icon={<Landmark className="h-4 w-4" />} label="Govt" active={role === "gov_admin"} onClick={() => setRole("gov_admin")} />
            </div>
          </div>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <Field label="Email">
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
            </Field>
            <Field label="Password">
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
            </Field>
            <button type="submit" className="h-11 w-full rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90">Sign in</button>
          </form>
          <p className="mt-5 text-center text-sm text-muted-foreground">
            New to EduLink? <Link to="/register" className="font-medium text-primary hover:underline">Create account</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>{children}</label>;
}

function RoleBtn({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`flex flex-col items-center gap-1 rounded-md border p-3 text-xs font-medium transition-colors ${active ? "border-primary bg-primary/5 text-primary" : "border-input text-muted-foreground hover:bg-secondary"}`}>
      {icon}{label}
    </button>
  );
}
