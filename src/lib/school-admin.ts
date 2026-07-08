import { SCHOOLS } from "@/lib/mock-data";
import { sendSms, emitAppStatusEvent } from "@/lib/notifications";

export type ApplicantStatus = "Pending" | "Accepted" | "Rejected" | "Waitlisted";

export interface SchoolApplicant {
  id: string;
  schoolId: string;
  studentName: string;
  primarySchool: string;
  region: string;
  score: number;
  preferenceRank: number;
  applicationType: "FinalYear" | "Interview";
  submittedAt: string;
  status: ApplicantStatus;
  nationalId?: string;
  phone?: string;
  email?: string;
  // documents stored as data URLs or file names in mock
  documents?: Record<string, string>;
  midtermMarks?: number;
  dateOfBirth?: string;
  gender?: "Male" | "Female" | "Other";
  parentDetails?: { name: string; relationship: string; phone?: string; email?: string; occupation?: string }[];
  primarySubjects?: { subject: string; score: number; symbol: string }[];
  results?: { examName: string; year: number; totalScore: number; averageGrade: string; remarks?: string };
}

const STORAGE_KEY = "edulink_school_applicants";

function readAll(): Record<string, SchoolApplicant[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, SchoolApplicant[]>;
  } catch {
    return {};
  }
}

function writeAll(data: Record<string, SchoolApplicant[]>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function loadSchoolApplicants(schoolId: string) {
  const all = readAll();
  if (all[schoolId]) return all[schoolId];

  // initialize with some mock applicants for new schools
  const now = Date.now();
  const seedNames = [
    "Sipho Dlamini",
    "Nomsa Mabuza",
    "Thabo Nxumalo",
    "Linda Khumalo",
    "Bongani Hlatshwayo",
    "Zanele Maphalala",
    "Sibusiso Zwane",
    "Palesa Dube",
    "Mandla Sithole",
    "Lindiwe Simelane",
    "Khulekani Dlamini",
    "Gugu Mavuso",
    "Nokuthula Motsa",
    "Fortunate Motsa",
    "Jabulani Hlophe",
    "Thandeka Mabuza",
    "Nkosinathi Nkambule",
    "Siphiwe Magagula",
    "Bupe Dlamini",
    "Anele Mlangeni",
    "Thembi Maseko",
    "Khomotso Ndlovu",
    "Mapule Gamedze",
    "Musa Vilakati",
    "Zinhle Dube",
  ];

  const subjects = ["Mathematics", "English", "Science", "History", "Geography", "Siswati"];

  const items: SchoolApplicant[] = Array.from({ length: 25 }).map((_, i) => {
    const name = seedNames[i % seedNames.length];
    const dob = new Date(now - ((13 + (i % 3)) * 365 + (i % 365)) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const gender = i % 2 === 0 ? "Male" : "Female";
    const primarySubjects = subjects.map((s, idx) => {
      const score = Math.min(100, 45 + ((i * 7 + idx * 11) % 56));
      const symbol = score >= 80 ? "A" : score >= 70 ? "B" : score >= 60 ? "C" : "D";
      return { subject: s, score, symbol };
    });
    const totalScore = primarySubjects.reduce((s, x) => s + x.score, 0);
    const avg = Math.round(totalScore / primarySubjects.length);
    return {
      id: `${schoolId}-app-${i + 1}`,
      schoolId,
      studentName: name,
      primarySchool: `St. ${name.split(" ")[1] ?? "Mary"} Primary`,
      region: ["Hhohho", "Manzini", "Shiselweni", "Lubombo"][i % 4],
      score: avg,
      preferenceRank: (i % 4) + 1,
      applicationType: i % 4 === 0 ? "Interview" : "FinalYear",
      submittedAt: new Date(now - i * 86400000).toISOString(),
      status: i % 7 === 0 ? "Accepted" : i % 6 === 0 ? "Waitlisted" : i % 5 === 0 ? "Rejected" : "Pending",
      nationalId: `NID${100000 + i}`,
      phone: `+2687${600000 + (i % 100000)}`,
      email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
      documents: {},
      midtermMarks: 40 + (i * 4) % 61,
      dateOfBirth: dob,
      gender: gender as any,
      parentDetails: [
        { name: `${name.split(" ")[0]} M.`, relationship: "Mother", phone: `+2687${700000 + i}`, email: `parent${i + 1}@example.com`, occupation: i % 2 === 0 ? "Teacher" : "Farmer" },
        { name: `${name.split(" ")[0]} F.`, relationship: "Father", phone: `+2686${500000 + i}`, email: `guardian${i + 1}@example.com`, occupation: i % 3 === 0 ? "Trader" : "Clerk" },
      ],
      primarySubjects,
      results: { examName: "Primary Leaving Exam", year: 2025 - (i % 3), totalScore, averageGrade: avg >= 80 ? "A" : avg >= 70 ? "B" : avg >= 60 ? "C" : "D", remarks: avg >= 70 ? "Good performance" : "Needs improvement" },
    };
  });

  all[schoolId] = items;
  writeAll(all);
  return items;
}

export function saveSchoolApplicants(schoolId: string, items: SchoolApplicant[]) {
  const all = readAll();
  all[schoolId] = items;
  writeAll(all);
}

export function updateApplicantStatus(schoolId: string, applicantId: string, status: ApplicantStatus) {
  const all = readAll();
  const items = all[schoolId] ?? [];
  const idx = items.findIndex((a) => a.id === applicantId);
  if (idx === -1) return null;
  items[idx] = { ...items[idx], status };
  const updated = items[idx];
  all[schoolId] = items;
  writeAll(all);
  // Emit a browser event for other parts of the app to listen to
  try {
    emitAppStatusEvent(updated);
  } catch {}
  // Attempt SMS notification (stub) if phone available
  try {
    if (updated.phone) {
      sendSms(updated.phone, `Your application status changed to ${updated.status}`);
    }
  } catch {}
  return updated;
}

export function getAllApplicants() {
  const all = readAll();
  return Object.values(all).flat();
}
