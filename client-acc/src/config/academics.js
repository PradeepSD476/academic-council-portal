// Shared academic lists used by the course and document admin pages and filters.
export const BRANCHES = ["AI", "CS", "CB", "EE", "MT", "MC", "CE", "MM", "PH", "CM", "VL", "PC", "ST", "GT", "ES", "ME", "CT", "EC"];

export const PROGRAMS = [
  { value: "BTECH", label: "B.Tech" },
  { value: "MTECH", label: "M.Tech" },
  { value: "MSC", label: "M.Sc" },
  { value: "PHD", label: "PhD" },
];

export const programLabel = (value) => PROGRAMS.find((p) => p.value === value)?.label || value;

export const DOCUMENT_CATEGORIES = [
  { value: "CURRICULUM", label: "Curriculum" },
  { value: "ACADEMIC_CALENDAR", label: "Academic calendar" },
  { value: "HOLIDAYS", label: "Holidays" },
  { value: "TIMETABLE", label: "Timetables" },
  { value: "FORMATS", label: "Forms & formats" },
  { value: "OTHER", label: "Other" },
];

export const categoryLabel = (value) => DOCUMENT_CATEGORIES.find((c) => c.value === value)?.label || value;

// Admission years offered in the batch filters: this year and the eight before it.
export const recentBatches = (count = 9) => {
  const year = new Date().getFullYear();
  return Array.from({ length: count }, (_, i) => year - i);
};

// Who a document is tagged for, e.g. "B.Tech · CS, AI · 2024 batch". Untagged means everyone.
export const audienceLabel = (doc) => {
  const parts = [];
  if (doc?.program) parts.push(programLabel(doc.program));
  if (doc?.branches?.length) parts.push(doc.branches.join(", "));
  if (doc?.admissionYear) parts.push(`${doc.admissionYear} batch`);
  return parts.length ? parts.join(" · ") : "Everyone";
};
