// Ecole curriculum source of truth.
// The AI is instructed to teach and test from THIS data, not invent its own syllabus.

export const EDUCATION_LEVELS = ["School", "B.Tech", "Diploma", "Other"] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

export const SCHOOL_CLASSES = Array.from({ length: 12 }, (_, i) => String(i + 1));

export const STREAMS = ["Science", "Commerce", "Arts", "Other"] as const;

export const BTECH_BRANCHES = [
  "CSE",
  "AI & ML",
  "ECE",
  "EEE",
  "ME",
  "Civil",
  "IT",
  "Other",
] as const;

export const BTECH_SEMESTERS = Array.from({ length: 8 }, (_, i) => `Semester ${i + 1}`);

const TOPIC_SETS: Record<string, string[]> = {
  Java: [
    "Variables",
    "Loops",
    "Functions",
    "OOP Basics",
    "Inheritance",
    "Polymorphism",
    "Exception Handling",
    "Collections",
  ],
  Python: [
    "Variables & Data Types",
    "Control Flow",
    "Functions",
    "Lists & Dictionaries",
    "OOP in Python",
    "File Handling",
    "Modules & Packages",
  ],
  "Data Structures": [
    "Arrays",
    "Linked Lists",
    "Stacks",
    "Queues",
    "Trees",
    "Graphs",
    "Hashing",
    "Sorting Algorithms",
  ],
  "Operating Systems": [
    "Processes & Threads",
    "CPU Scheduling",
    "Memory Management",
    "Deadlocks",
    "File Systems",
    "Synchronization",
  ],
  "Computer Networks": [
    "OSI Model",
    "TCP/IP",
    "Routing",
    "Network Security",
    "DNS & HTTP",
    "Congestion Control",
  ],
  DBMS: [
    "ER Model",
    "Normalization",
    "SQL Basics",
    "Joins & Subqueries",
    "Transactions",
    "Indexing",
  ],
  Mathematics: [
    "Algebra",
    "Calculus",
    "Matrices",
    "Probability",
    "Trigonometry",
    "Coordinate Geometry",
  ],
  "Engineering Mathematics": [
    "Linear Algebra",
    "Differential Equations",
    "Vector Calculus",
    "Complex Numbers",
    "Probability & Statistics",
  ],
  Physics: [
    "Mechanics",
    "Thermodynamics",
    "Optics",
    "Electromagnetism",
    "Modern Physics",
  ],
  Chemistry: [
    "Atomic Structure",
    "Chemical Bonding",
    "Periodic Table",
    "Organic Chemistry",
    "Thermochemistry",
  ],
  Biology: [
    "Cell Biology",
    "Genetics",
    "Human Physiology",
    "Ecology",
    "Evolution",
  ],
  "Computer Science": [
    "Programming Basics",
    "Data Types",
    "Control Structures",
    "Functions",
    "Object-Oriented Programming",
  ],
  Accountancy: [
    "Journal Entries",
    "Ledger & Trial Balance",
    "Financial Statements",
    "Depreciation",
    "Partnership Accounts",
  ],
  "Business Studies": [
    "Nature of Business",
    "Forms of Organisation",
    "Marketing Management",
    "Financial Management",
  ],
  Economics: [
    "Demand & Supply",
    "National Income",
    "Money & Banking",
    "Market Structures",
  ],
  History: ["Ancient History", "Medieval History", "Modern History", "World Wars"],
  Geography: ["Physical Geography", "Climate", "Natural Resources", "Human Geography"],
  "Political Science": ["Constitution", "Government Structures", "International Relations"],
  English: ["Grammar", "Reading Comprehension", "Writing Skills", "Literature"],
  "Digital Electronics": ["Logic Gates", "Boolean Algebra", "Combinational Circuits", "Sequential Circuits"],
  "Electric Circuits": ["Circuit Laws", "AC Fundamentals", "Network Theorems", "Resonance"],
  Mechanics: ["Statics", "Dynamics", "Strength of Materials", "Kinematics"],
  "Engineering Drawing": ["Projections", "Sectional Views", "Isometric Drawing", "CAD Basics"],
  "Machine Learning": ["Regression", "Classification", "Clustering", "Neural Networks", "Model Evaluation"],
  "Artificial Intelligence": ["Search Algorithms", "Knowledge Representation", "Expert Systems", "Neural Networks"],
};

function topics(subject: string): string[] {
  return TOPIC_SETS[subject] ?? ["Introduction", "Core Concepts", "Practice & Application"];
}

export interface SubjectDef {
  name: string;
  topics: string[];
}

function buildSubjects(names: string[]): SubjectDef[] {
  return names.map((name) => ({ name, topics: topics(name) }));
}

// --- School ---
function schoolSubjects(klass: string, stream?: string): SubjectDef[] {
  const num = parseInt(klass, 10);
  if (num <= 8) {
    return buildSubjects(["Mathematics", "Physics", "Chemistry", "Biology", "English", "History", "Geography"]);
  }
  if (num <= 10) {
    return buildSubjects(["Mathematics", "Physics", "Chemistry", "Biology", "English", "Computer Science"]);
  }
  // 11 / 12 depends on stream
  switch (stream) {
    case "Science":
      return buildSubjects(["Physics", "Chemistry", "Mathematics", "Biology", "Computer Science", "English"]);
    case "Commerce":
      return buildSubjects(["Accountancy", "Business Studies", "Economics", "Mathematics", "English"]);
    case "Arts":
      return buildSubjects(["History", "Geography", "Political Science", "Economics", "English"]);
    default:
      return buildSubjects(["Mathematics", "English", "Computer Science"]);
  }
}

// --- B.Tech ---
function btechSubjects(branch: string, semester: string): SubjectDef[] {
  const semNum = parseInt(semester.replace("Semester ", ""), 10);
  if (semNum <= 2) {
    return buildSubjects(["Engineering Mathematics", "Physics", "Chemistry", "Java", "Engineering Drawing"]);
  }
  const byBranch: Record<string, string[]> = {
    CSE: ["Data Structures", "DBMS", "Operating Systems", "Computer Networks", "Java", "Python"],
    "AI & ML": ["Data Structures", "Machine Learning", "Artificial Intelligence", "Python", "DBMS"],
    ECE: ["Digital Electronics", "Electric Circuits", "Computer Networks", "Engineering Mathematics"],
    EEE: ["Electric Circuits", "Digital Electronics", "Engineering Mathematics", "Mechanics"],
    ME: ["Mechanics", "Engineering Drawing", "Engineering Mathematics", "Physics"],
    Civil: ["Mechanics", "Engineering Drawing", "Engineering Mathematics"],
    IT: ["Data Structures", "DBMS", "Computer Networks", "Java", "Python"],
    Other: ["Engineering Mathematics", "Data Structures", "Python"],
  };
  return buildSubjects(byBranch[branch] ?? byBranch.Other);
}

// --- Diploma / Other ---
function genericSubjects(): SubjectDef[] {
  return buildSubjects(["Mathematics", "Physics", "Java", "Python", "English"]);
}

export function getSubjectsFor(params: {
  educationLevel: EducationLevel;
  classOrSemester: string;
  stream?: string | null;
  branch?: string | null;
}): SubjectDef[] {
  const { educationLevel, classOrSemester, stream, branch } = params;
  if (educationLevel === "School") {
    return schoolSubjects(classOrSemester.replace("Class ", ""), stream ?? undefined);
  }
  if (educationLevel === "B.Tech") {
    return btechSubjects(branch ?? "Other", classOrSemester);
  }
  return genericSubjects();
}

export function getTopicsForSubject(subjects: SubjectDef[], subjectName: string): string[] {
  return subjects.find((s) => s.name === subjectName)?.topics ?? topics(subjectName);
}
