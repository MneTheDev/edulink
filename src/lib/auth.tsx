import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Role = "student" | "school_admin" | "gov_admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  studentId?: string;
}

export interface Student {
  id: string;
  fullName: string;
  nationalId: string;
  pin: string;
  phoneNumber: string;
  email: string;
  currentSchool: string;
  gradeLevel: string;
  midtermReportUrl: string;
  profilePhotoUrl?: string;
  verified: boolean;
  flaggedReason?: string;
  createdAt: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, role: Role, name?: string) => User;
  logout: () => void;
  linkStudentProfile: (studentId: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const USER_STORAGE_KEY = "edulink_user";
const APP_KEY = "edulink_application";
const STUDENT_REGISTRY_KEY = "edulink_students";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as User;
        if (parsed.role === "student" && parsed.studentId) {
          setUser(parsed);
        } else if (parsed.role === "student") {
          const registry = loadRegisteredStudents();
          const profile = registry.find((student) => student.email.trim().toLowerCase() === parsed.email.trim().toLowerCase());
          setUser(profile ? { ...parsed, studentId: profile.id } : parsed);
        } else {
          setUser(parsed);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const login = (email: string, role: Role, name?: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const registry = loadRegisteredStudents();
    const profile = role === "student" ? registry.find((student) => student.email.trim().toLowerCase() === normalizedEmail) : undefined;

    const u: User = {
      id: `user-${Date.now()}`,
      name: name || normalizedEmail.split("@")[0].replace(/\./g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      email: normalizedEmail,
      role,
      ...(profile ? { studentId: profile.id } : {}),
    };
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(u));
    setUser(u);
    return u;
  };

  const linkStudentProfile = (studentId: string) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, studentId };
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const logout = () => {
    localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, linkStudentProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

function persistStudentRegistry(students: Student[]) {
  localStorage.setItem(STUDENT_REGISTRY_KEY, JSON.stringify(students));
}

export function loadRegisteredStudents(): Student[] {
  try {
    const raw = localStorage.getItem(STUDENT_REGISTRY_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Student[];
  } catch {
    return [];
  }
}

export function loadStudentProfileByEmail(email: string): Student | null {
  const normalized = email.trim().toLowerCase();
  return loadRegisteredStudents().find((student) => student.email.trim().toLowerCase() === normalized) ?? null;
}

export function loadStudentProfileById(id: string): Student | null {
  return loadRegisteredStudents().find((student) => student.id === id) ?? null;
}

export function getRegisteredStudent(user: User | null): Student | null {
  if (!user || user.role !== "student") return null;
  const registry = loadRegisteredStudents();
  if (user.studentId) {
    return registry.find((student) => student.id === user.studentId) ?? registry.find((student) => student.email.trim().toLowerCase() === user.email.trim().toLowerCase()) ?? null;
  }
  return registry.find((student) => student.email.trim().toLowerCase() === user.email.trim().toLowerCase()) ?? null;
}

export function registerStudentProfile(input: Omit<Student, "id" | "createdAt" | "verified" | "flaggedReason">): Student {
  const normalizedId = input.nationalId.trim();
  const normalizedEmail = input.email.trim().toLowerCase();
  const students = loadRegisteredStudents();

  if (students.some((student) => student.nationalId === normalizedId)) {
    throw new Error("A student with this National ID already exists.");
  }
  if (students.some((student) => student.email.trim().toLowerCase() === normalizedEmail)) {
    throw new Error("A student with this email already exists.");
  }

  const student: Student = {
    ...input,
    id: `student-${Date.now()}`,
    nationalId: normalizedId,
    email: normalizedEmail,
    verified: false,
    createdAt: new Date().toISOString(),
  };
  const next = [...students, student];
  persistStudentRegistry(next);
  return student;
}

export function updateStudentProfile(student: Student): Student {
  const students = loadRegisteredStudents().map((current) => (current.id === student.id ? student : current));
  persistStudentRegistry(students);
  return student;
}

export function verifyStudent(id: string): Student | null {
  const student = loadStudentProfileById(id);
  if (!student) return null;
  return updateStudentProfile({ ...student, verified: true });
}

export function flagStudent(id: string, reason: string | null): Student | null {
  const student = loadStudentProfileById(id);
  if (!student) return null;
  return updateStudentProfile({ ...student, flaggedReason: reason ?? undefined });
}

// ============================================================
// Application persistence (mock)
// ============================================================

export type AppStatus = "Draft" | "In Progress" | "Submitted" | "Pending" | "Accepted" | "Rejected" | "Waitlisted";

export interface StudentApplication {
  studentId: string;
  profile: {
    fullName: string;
    idNumber: string;
    dob: string;
    gender: string;
    region: string;
    resultsDoc: string;
    idDoc: string;
  };
  contact: {
    phone: string;
    email: string;
    address: string;
    city: string;
  };
  guardian: {
    name: string;
    relationship: string;
    phone: string;
    email: string;
    occupation: string;
  };
  schoolIds: string[]; // ordered = ranking; first = primary
  applicationType: "FinalYear" | "Interview";
  currentStep: number;
  submittedAt: string | null;
  status: AppStatus;
}

export function emptyApplication(studentId = ""): StudentApplication {
  return {
    studentId,
    profile: { fullName: "", idNumber: "", dob: "", gender: "", region: "Hhohho", resultsDoc: "", idDoc: "" },
    contact: { phone: "", email: "", address: "", city: "" },
    guardian: { name: "", relationship: "", phone: "", email: "", occupation: "" },
    schoolIds: [],
    applicationType: "FinalYear",
    currentStep: 0,
    submittedAt: null,
    status: "Draft",
  };
}

export function loadApplication(): StudentApplication | null {
  try {
    const raw = localStorage.getItem(APP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Backfill missing fields from older drafts
    return { ...emptyApplication(), ...parsed,
      profile: { ...emptyApplication().profile, ...(parsed.profile ?? {}) },
      contact: { ...emptyApplication().contact, ...(parsed.contact ?? {}) },
      guardian: { ...emptyApplication().guardian, ...(parsed.guardian ?? {}) },
    };
  } catch {
    return null;
  }
}

export function saveApplication(app: StudentApplication) {
  localStorage.setItem(APP_KEY, JSON.stringify(app));
}

export function clearApplication() {
  localStorage.removeItem(APP_KEY);
}

/** Add a school to the current draft (creating one if needed). Returns updated app. */
export function addSchoolToDraft(schoolId: string, studentId?: string): StudentApplication {
  const existing = loadApplication() ?? emptyApplication(studentId ?? "");
  if (!existing.schoolIds.includes(schoolId)) {
    existing.schoolIds = [...existing.schoolIds, schoolId];
  }
  if (studentId) {
    existing.studentId = studentId;
  }
  if (existing.status === "Draft" && existing.schoolIds.length > 0 && hasAnyProfileData(existing)) {
    existing.status = "In Progress";
  }
  saveApplication(existing);
  return existing;
}

function hasAnyProfileData(a: StudentApplication): boolean {
  return !!(a.profile.fullName || a.profile.idNumber || a.contact.phone || a.guardian.name);
}

/** Compute completion percentage based on filled sections. */
export function computeApplicationProgress(app: StudentApplication | null): number {
  if (!app) return 0;
  const checks: boolean[] = [
    !!app.schoolIds.length,                                              // school selected
    !!(app.profile.fullName && app.profile.idNumber && app.profile.dob), // personal
    !!(app.contact.phone && app.contact.email && app.contact.address),   // contact
    !!(app.guardian.name && app.guardian.phone),                          // guardian
    !!app.profile.resultsDoc,                                            // results upload
    !!app.profile.idDoc,                                                 // id upload
    !!app.submittedAt,                                                   // submitted
  ];
  const done = checks.filter(Boolean).length;
  return Math.round((done / checks.length) * 100);
}
