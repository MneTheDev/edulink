import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SchoolCard } from "@/components/SchoolCard";
import { REGIONS, SCHOOLS } from "@/lib/mock-data";
import { Search } from "lucide-react";

export const Route = createFileRoute("/schools")({
  component: SchoolsPage,
});

function SchoolsPage() {
  const [q, setQ] = useState("");
  const [region, setRegion] = useState<string>("");
  const [boarding, setBoarding] = useState<string>("");
  const [gender, setGender] = useState<string>("");
  const [maxFee, setMaxFee] = useState<number>(35000);
  const [interview, setInterview] = useState<string>("");

  const allSubjects = useMemo(() => Array.from(new Set(SCHOOLS.flatMap((s) => s.subjects))).sort(), []);
  const [subject, setSubject] = useState("");

  const filtered = useMemo(() => {
    return SCHOOLS.filter((s) => {
      if (q && !s.name.toLowerCase().includes(q.toLowerCase())) return false;
      if (region && s.region !== region) return false;
      if (boarding === "yes" && !s.boarding) return false;
      if (boarding === "no" && s.boarding) return false;
      if (gender && s.gender !== gender) return false;
      if (s.fees > maxFee) return false;
      if (subject && !s.subjects.includes(subject)) return false;
      if (interview === "enabled" && !s.interviewEnabled) return false;
      if (interview === "disabled" && s.interviewEnabled) return false;
      return true;
    });
  }, [q, region, boarding, gender, maxFee, subject, interview]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <section className="border-b bg-card">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">School Directory</h1>
            <p className="mt-2 text-muted-foreground">Browse {SCHOOLS.length} accredited high schools across Eswatini.</p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Search & filters */}
          <div className="rounded-xl border bg-card p-4 shadow-[var(--shadow-card)] sm:p-5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by school name..."
                className="h-11 w-full rounded-md border border-input bg-background pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <Select label="Region" value={region} onChange={setRegion} options={[{ v: "", l: "All regions" }, ...REGIONS.map((r) => ({ v: r, l: r }))]} />
              <Select label="Boarding" value={boarding} onChange={setBoarding} options={[{ v: "", l: "Any" }, { v: "yes", l: "Boarding" }, { v: "no", l: "Day only" }]} />
              <Select label="Gender" value={gender} onChange={setGender} options={[{ v: "", l: "All" }, { v: "Mixed", l: "Mixed" }, { v: "Boys", l: "Boys" }, { v: "Girls", l: "Girls" }]} />
              <Select label="Subject" value={subject} onChange={setSubject} options={[{ v: "", l: "Any subject" }, ...allSubjects.map((s) => ({ v: s, l: s }))]} />
              <Select label="Interviews" value={interview} onChange={setInterview} options={[
                { v: "", l: "Any interview status" },
                { v: "enabled", l: "Interview enabled" },
                { v: "disabled", l: "No interview" },
              ]} />
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Max fees: E {maxFee.toLocaleString()}</label>
                <input type="range" min={5000} max={35000} step={1000} value={maxFee} onChange={(e) => setMaxFee(Number(e.target.value))} className="h-11 w-full accent-[var(--color-primary)]" />
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">{filtered.length} schools found</p>
          </div>

          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((s) => (
              <SchoolCard key={s.id} school={s} />
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="mt-8 rounded-xl border border-dashed bg-card p-12 text-center text-muted-foreground">No schools match your filters. Try widening your search.</div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { v: string; l: string }[] }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring">
        {options.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
    </div>
  );
}
