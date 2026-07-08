export type Region = "Hhohho" | "Manzini" | "Lubombo" | "Shiselweni";
export const REGIONS: Region[] = ["Hhohho", "Manzini", "Lubombo", "Shiselweni"];

export interface School {
  id: string;
  name: string;
  region: Region;
  fees: number;
  boarding: boolean;
  gender: "Boys" | "Girls" | "Mixed";
  subjects: string[];
  capacity: number;
  filled: number;
  interviewEnabled: boolean;
}

const SUBJECT_POOL = [
  "Mathematics", "English", "SiSwati", "Physics", "Chemistry", "Biology",
  "History", "Geography", "Accounting", "Business Studies", "Agriculture",
  "Computer Studies", "Religious Education", "Art & Design",
];

const SCHOOL_NAMES_BY_REGION: Record<Region, string[]> = {
  Hhohho: [
    "Mbabane Central High", "Waterford Kamhlaba", "St. Marks High", "Sifundzani High",
    "Lobamba National", "Pigg's Peak Senior", "Nhlangano Heights", "Ebenezer Christian",
    "Mater Dolorosa", "Ngwane Park High", "Salesian High", "Mbuluzi Senior",
    "Mhlume Combined", "Mhlambanyatsi Royal", "Bulembu Academy", "Hhohho Valley",
    "Mzilikazi High", "Ngwenya Secondary", "Lozitha High", "Royal Swazi High",
  ],
  Manzini: [
    "Manzini Central", "St. Michael's High", "Salesian Secondary", "Manzini Nazarene",
    "Enjabulweni High", "Mankayane Senior", "Bhunya Secondary", "Malkerns Valley",
    "Lozitha Manzini", "Ngwane Central", "Sigombeni High", "Matsapha Tech",
    "Logoba High", "Manzini Industrial", "Kwaluseni Senior", "Sidvokodvo High",
    "Mhlatane High", "Kalanga Secondary", "Lugongolweni High", "Manzini United",
  ],
  Lubombo: [
    "Siteki Central", "Lomahasha High", "Lubombo Secondary", "Big Bend High",
    "Mhlume Sugar High", "Sithobela Senior", "Tikhuba High", "Hlane National",
    "Vuvulane Combined", "Tshaneni Senior", "Mpolonjeni High", "Lavumisa High",
    "Nsoko Secondary", "Maphungwane High", "St. Philip's", "Lubuli Senior",
    "Manyatsini High", "Lomahasha Border", "Mlawula High", "Siteki Nazarene",
  ],
  Shiselweni: [
    "Nhlangano Central", "Hlatikulu High", "Mahamba Senior", "Lavumisa Border",
    "Hluti Secondary", "Mbangweni High", "Gege Senior", "Sandlane Combined",
    "Zombodze National", "Kubuta High", "Maloma High", "St. Theresa's",
    "Matsanjeni Senior", "Sidvwashini High", "Sicunusa Secondary", "Mhlosheni High",
    "Ngudzeni High", "Hluthi Combined", "Mankayane Border", "Nhlangano Heights II",
  ],
};

function seededSchools(): School[] {
  const list: School[] = [];
  let id = 1;
  for (const region of REGIONS) {
    for (const name of SCHOOL_NAMES_BY_REGION[region]) {
      const seed = id * 7;
      const subjectCount = 6 + (seed % 6);
      const subjects = [...SUBJECT_POOL].sort((a, b) => ((a.charCodeAt(0) + seed) % 7) - ((b.charCodeAt(0) + seed) % 7)).slice(0, subjectCount);
      const fees = 5000 + ((seed * 137) % 25) * 1000;
      const boarding = seed % 3 !== 0;
      const gender = (["Mixed", "Mixed", "Mixed", "Boys", "Girls"] as const)[seed % 5];
      const capacity = 60 + (seed % 8) * 20;
      const filled = Math.floor(capacity * (0.4 + ((seed % 50) / 100)));
      const interviewEnabled = seed % 2 === 0;
      list.push({
        id: `sch-${id}`, name, region, fees, boarding, gender, subjects, capacity, filled, interviewEnabled,
      });
      id++;
    }
  }
  return list;
}

export const SCHOOLS: School[] = seededSchools();

export function getSchool(id: string) {
  return SCHOOLS.find((s) => s.id === id);
}

// Mock applicants for school admin view
export interface ParentDetail {
  name: string;
  relationship: "Mother" | "Father" | "Guardian";
  phone: string;
  email: string;
  occupation: string;
}

export interface SubjectResult {
  subject: string;
  symbol: string;
  score: number;
}

export interface Applicant {
  id: string;
  studentName: string;
  score: number;
  preferenceRank: number;
  status: "Pending" | "Accepted" | "Rejected" | "Waitlisted";
  region: Region;
  dateOfBirth: string;
  gender: "Male" | "Female";
  primarySchool: string;
  nationalId: string;
  parentDetails: ParentDetail[];
  results: {
    examName: string;
    year: number;
    totalScore: number;
    averageGrade: string;
    remarks: string;
  };
  primarySubjects: SubjectResult[];
}

const SUBJECT_SYMBOLS = ["A+", "A", "B+", "B", "C+", "C", "D", "E"];
const PRIMARY_SCHOOLS = [
  "Mkhaya Primary", "Luhle Primary", "Sibebe Primary", "Nkosi Primary",
  "Mahamba Primary", "Nkomazi Primary", "Luyengo Primary", "Phumlani Primary",
];

export function generateApplicants(schoolId: string): Applicant[] {
  const names = [
    "Sipho Dlamini", "Thandi Nkosi", "Mandla Khumalo", "Nomsa Mthethwa",
    "Bongani Simelane", "Lindiwe Magagula", "Themba Hlatshwayo", "Zanele Mavuso",
    "Sandile Gama", "Phindile Shongwe", "Musa Vilakati", "Nelisiwe Mamba",
    "Khulekani Maseko", "Sibongile Nxumalo", "Mfundo Mabuza", "Thembi Dube",
    "Lwazi Mhlanga", "Phumzile Tsabedze", "Sabelo Motsa", "Nokwanda Kunene",
  ];
  const seed = parseInt(schoolId.replace("sch-", ""), 10) || 1;
  return names.map((studentName, i) => {
    const gender = i % 2 === 0 ? "Male" : "Female" as const;
    const primarySchool = PRIMARY_SCHOOLS[(seed + i) % PRIMARY_SCHOOLS.length];
    const totalScore = 250 + ((seed * (i + 1) * 7) % 80);
    const averageGrade = totalScore >= 300 ? "A" : totalScore >= 270 ? "B+" : totalScore >= 240 ? "B" : "C+";
    const subjectCount = 8 + ((seed + i) % 3); // 8-10 subjects
    const primarySubjects: SubjectResult[] = Array.from({ length: subjectCount }, (_, subjectIndex) => {
      const subject = SUBJECT_POOL[(seed + i + subjectIndex) % SUBJECT_POOL.length];
      const score = 40 + ((seed + subjectIndex + i) * 6) % 61;
      const symbol = SUBJECT_SYMBOLS[Math.min(SUBJECT_SYMBOLS.length - 1, Math.floor((100 - score) / 12))];
      return { subject, score, symbol };
    });

    const parentDetails: ParentDetail[] = [
      {
        name: `${studentName.split(" ")[0]}'s Mother`,
        relationship: "Mother",
        phone: `+268 7${seed}${i}5${(i + 1) % 10}3`,
        email: `${studentName.split(" ")[0].toLowerCase()}@example.com`,
        occupation: ["Teacher", "Nurse", "Clerk", "Trader", "Driver"][(seed + i) % 5],
      },
      {
        name: `${studentName.split(" ")[0]}'s Father`,
        relationship: "Father",
        phone: `+268 7${seed}${i}4${(i + 2) % 10}8`,
        email: `${studentName.split(" ")[0].toLowerCase()}.father@example.com`,
        occupation: ["Farmer", "Security Guard", "Mechanic", "Accountant", "Shop Owner"][(seed + i + 1) % 5],
      },
    ];

    return {
      id: `${schoolId}-app-${i}`,
      studentName,
      score: 60 + ((seed * (i + 1) * 13) % 40),
      preferenceRank: 1 + ((seed + i) % 4),
      status: (["Pending", "Pending", "Pending", "Accepted", "Waitlisted", "Rejected"] as const)[(seed + i) % 6],
      region: REGIONS[(seed + i) % 4],
      dateOfBirth: `200${3 + (i % 3)}-${String(3 + ((seed + i) % 9)).padStart(2, "0")}-${String(10 + ((seed + i) % 18)).padStart(2, "0")}`,
      gender,
      primarySchool,
      nationalId: `MD${seed}${i}9${(i + 2) % 10}4`,
      parentDetails,
      results: {
        examName: "Primary School Leaving Examination",
        year: 2024,
        totalScore,
        averageGrade,
        remarks: averageGrade === "A" ? "Excellent candidate" : averageGrade === "B+" ? "Strong performance" : "Good potential",
      },
      primarySubjects,
    };
  });
}
