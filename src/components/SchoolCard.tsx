import { useNavigate } from "@tanstack/react-router";
import { MapPin, Home, Users, BookOpen } from "lucide-react";
import type { School } from "@/lib/mock-data";
import { addSchoolToDraft, getRegisteredStudent, useAuth } from "@/lib/auth";

interface Props {
  school: School;
  action?: "apply" | "add" | "added";
  onAdd?: () => void;
}

export function SchoolCard({ school, action = "apply", onAdd }: Props) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleApply = () => {
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    if (user.role !== "student") {
      navigate({ to: "/login" });
      return;
    }
    const student = getRegisteredStudent(user);
    if (!student) {
      navigate({ to: "/register" });
      return;
    }
    addSchoolToDraft(school.id, student.id);
    navigate({ to: "/student/apply" });
  };

  return (
    <div className="group flex flex-col rounded-xl border bg-card p-5 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)]">
      <div className="mb-3 flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold leading-tight text-foreground">{school.name}</h3>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">{school.gender}</span>
      </div>
      <div className="grid gap-2 text-sm text-muted-foreground">
        <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-accent" /> {school.region} Region</div>
        <div className="flex items-center gap-2"><Home className="h-4 w-4 text-accent" /> {school.boarding ? "Boarding available" : "Day school"}</div>
        <div className="flex items-center gap-2"><Users className="h-4 w-4 text-accent" /> {school.filled}/{school.capacity} enrolled</div>
        <div className="flex items-start gap-2"><BookOpen className="h-4 w-4 shrink-0 text-accent mt-0.5" />
          <span className="line-clamp-2">{school.subjects.slice(0, 5).join(", ")}{school.subjects.length > 5 ? "…" : ""}</span>
        </div>
        <div>
          <span className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${school.interviewEnabled ? "bg-success/10 text-success" : "bg-muted/10 text-muted-foreground"}`}>
            {school.interviewEnabled ? "Interview enabled" : "No interview"}
          </span>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between border-t pt-4">
        <div>
          <div className="text-xs text-muted-foreground">Annual fees</div>
          <div className="text-base font-semibold text-foreground">E {school.fees.toLocaleString()}</div>
        </div>
        {action === "apply" && (
          <button onClick={handleApply} className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Apply
          </button>
        )}
        {action === "add" && (
          <button onClick={onAdd} className="inline-flex h-9 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground hover:opacity-90">
            Add
          </button>
        )}
        {action === "added" && (
          <button onClick={onAdd} className="inline-flex h-9 items-center rounded-md border px-4 text-sm font-medium text-foreground hover:bg-secondary">
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
