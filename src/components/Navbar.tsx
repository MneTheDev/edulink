import { Link } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";
import { useAuth } from "@/lib/auth";

export function Navbar() {
  const { user } = useAuth();
  const dashHref = user
    ? user.role === "student"
      ? "/student"
      : user.role === "school_admin"
        ? "/school-admin"
        : "/gov-admin"
    : "/login";

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-card/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-foreground">EduLink</div>
            <div className="text-xs text-muted-foreground">Eswatini</div>
          </div>
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          <Link to="/" className="text-sm font-medium text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground" }} activeOptions={{ exact: true }}>Home</Link>
          <Link to="/schools" className="text-sm font-medium text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground" }}>Schools</Link>
          <Link to={dashHref} className="text-sm font-medium text-muted-foreground hover:text-foreground">Dashboard</Link>
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <Link to={dashHref} className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              {user.name.split(" ")[0]}
            </Link>
          ) : (
            <>
              <Link to="/login" className="hidden sm:inline-flex h-9 items-center rounded-md px-4 text-sm font-medium text-foreground hover:bg-secondary">Log in</Link>
              <Link to="/register" className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">Get started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
