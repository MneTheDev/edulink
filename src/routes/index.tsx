import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ArrowRight, School, MapPin, Bell, UserPlus, ListChecks, BarChart3, GraduationCap } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5" />
          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-32">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-[var(--shadow-card)]">
                <span className="h-2 w-2 rounded-full bg-accent" />
                Ministry of Education and Training • Kingdom of Eswatini
              </div>
              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Apply to any high school in <span className="text-primary">Eswatini</span> from one national platform
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-base text-muted-foreground sm:text-lg">
                EduLink centralizes Form 1 admissions for every public and private high school in the country. Create one profile, rank your preferences, and track results in real time.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link to="/register" className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-elevated)] hover:bg-primary/90">
                  Apply Now <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/schools" className="inline-flex h-11 items-center gap-2 rounded-md border bg-card px-6 text-sm font-semibold text-foreground hover:bg-secondary">
                  Browse Schools
                </Link>
              </div>
            </div>

            {/* Stats */}
            <div className="mx-auto mt-16 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
              <Stat icon={<School className="h-5 w-5" />} value="80+" label="Schools nationwide" />
              <Stat icon={<MapPin className="h-5 w-5" />} value="4" label="Regions covered" />
              <Stat icon={<Bell className="h-5 w-5" />} value="Real-time" label="Application tracking" />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="bg-card py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">How it works</h2>
              <p className="mt-3 text-muted-foreground">Four simple steps from registration to admission.</p>
            </div>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <Step n={1} icon={<UserPlus className="h-5 w-5" />} title="Create profile" desc="Register with your ID number and academic results." />
              <Step n={2} icon={<School className="h-5 w-5" />} title="Choose schools" desc="Browse and filter 80+ schools across all four regions." />
              <Step n={3} icon={<ListChecks className="h-5 w-5" />} title="Rank preferences" desc="Order your school choices like university admissions." />
              <Step n={4} icon={<BarChart3 className="h-5 w-5" />} title="Get results" desc="Track placement decisions in real time on your dashboard." />
            </div>
          </div>
        </section>

        {/* Role CTAs */}
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 lg:grid-cols-3">
              <RoleCard
                title="For Students"
                desc="Apply to multiple schools, rank preferences, upload results, and track your application."
                href="/register"
                cta="Start your application"
              />
              <RoleCard
                title="For School Admins"
                desc="Review applicants, manage capacity per grade, and make admission decisions."
                href="/login"
                cta="School admin login"
              />
              <RoleCard
                title="For Government"
                desc="National analytics on enrollment, capacity, and regional performance."
                href="/login"
                cta="Government portal"
              />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border bg-card p-5 shadow-[var(--shadow-card)]">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</div>
      <div>
        <div className="text-2xl font-bold text-foreground">{value}</div>
        <div className="text-sm text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

function Step({ n, icon, title, desc }: { n: number; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="relative rounded-xl border bg-background p-6 shadow-[var(--shadow-card)]">
      <div className="absolute -top-3 left-6 inline-flex h-6 items-center rounded-full bg-accent px-2 text-xs font-bold text-accent-foreground">STEP {n}</div>
      <div className="mt-2 mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}

function RoleCard({ title, desc, href, cta }: { title: string; desc: string; href: string; cta: string }) {
  return (
    <div className="group flex flex-col rounded-xl border bg-card p-6 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)]">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <GraduationCap className="h-5 w-5" />
      </div>
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      <p className="mt-2 flex-1 text-sm text-muted-foreground">{desc}</p>
      <Link to={href} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:gap-2 transition-all">
        {cta} <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
