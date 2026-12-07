// Generated card covers for courses: a colour gradient and a subject icon, chosen from the
// department prefix of the course code ("CS2101" -> "CS"). No image files are needed, and the same
// course always gets the same cover. Edit DEPARTMENTS to change how a subject looks.
import {
  Atom,
  BookOpen,
  Brain,
  Building2,
  Calculator,
  ChartLine,
  CircuitBoard,
  CodeXml,
  Cog,
  Cpu,
  Dna,
  FlaskConical,
  Layers,
  Microscope,
  Rocket,
  Sigma,
  Zap,
} from "lucide-react";

const gradient = (from, to) => `linear-gradient(135deg, ${from} 0%, ${to} 100%)`;

const PALETTES = {
  blue: gradient("#2563eb", "#1e40af"),
  indigo: gradient("#4f46e5", "#3730a3"),
  violet: gradient("#7c3aed", "#5b21b6"),
  teal: gradient("#0d9488", "#115e59"),
  emerald: gradient("#059669", "#065f46"),
  amber: gradient("#d97706", "#92400e"),
  orange: gradient("#ea580c", "#9a3412"),
  rose: gradient("#e11d48", "#9f1239"),
  pink: gradient("#db2777", "#9d174d"),
  sky: gradient("#0284c7", "#075985"),
  slate: gradient("#475569", "#1e293b"),
  cyan: gradient("#0891b2", "#155e75"),
};

const DEPARTMENTS = {
  CS: { palette: "blue", Icon: CodeXml },
  AI: { palette: "violet", Icon: Brain },
  MC: { palette: "indigo", Icon: Calculator },
  DS: { palette: "indigo", Icon: ChartLine },
  EE: { palette: "amber", Icon: Zap },
  EC: { palette: "orange", Icon: CircuitBoard },
  VL: { palette: "orange", Icon: Cpu },
  ME: { palette: "slate", Icon: Cog },
  AE: { palette: "sky", Icon: Rocket },
  CE: { palette: "teal", Icon: Building2 },
  CB: { palette: "emerald", Icon: FlaskConical },
  CH: { palette: "emerald", Icon: FlaskConical },
  BB: { palette: "emerald", Icon: Dna },
  MM: { palette: "cyan", Icon: Layers },
  MA: { palette: "indigo", Icon: Sigma },
  PH: { palette: "sky", Icon: Atom },
  HS: { palette: "rose", Icon: BookOpen },
  ST: { palette: "pink", Icon: ChartLine },
  NT: { palette: "teal", Icon: Microscope },
};

const FALLBACK_PALETTES = ["blue", "violet", "teal", "amber", "rose", "sky", "emerald", "pink"];

// Small stable string hash, so an unknown department still gets the same colour every visit.
function hash(text) {
  let value = 0;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value;
}

export const departmentOf = (courseCode = "") => (courseCode.match(/^[A-Za-z]+/)?.[0] || "").toUpperCase();

export function getCourseCover(courseCode = "") {
  const department = DEPARTMENTS[departmentOf(courseCode)];
  if (department) return { background: PALETTES[department.palette], Icon: department.Icon };
  const palette = FALLBACK_PALETTES[hash(courseCode) % FALLBACK_PALETTES.length];
  return { background: PALETTES[palette], Icon: BookOpen };
}

// Faint dot pattern laid over the gradient.
export const COVER_PATTERN = "radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1px)";
