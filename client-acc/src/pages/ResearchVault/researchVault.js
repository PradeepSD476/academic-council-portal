// Shared constants and helpers for the Research Vault pages.

export const VAULT_PATH = "/dashboard/research-vault";
export const SECTIONS = ["faculty", "experiences", "resources", "positions", "following"];

export const sectionPath = (section) => `${VAULT_PATH}?section=${section}`;
export const questionsPath = `${VAULT_PATH}/questions`;
export const facultyPath = (id) => `${VAULT_PATH}/faculty/${id}`;
export const positionPath = (id) => `${VAULT_PATH}/positions/${id}`;
export const experiencePath = (id) => `${VAULT_PATH}/experiences/${id}`;

export { RESEARCH_ADMIN_ROLES as ADMIN_ROLES } from "../../config/roles";

// ── API responses ──────────────────────────────────────────────────────────────
export const listOf = (response) => {
  const data = response?.data?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};
export const errorMessage = (error, fallback = "The request could not be completed.") =>
  error?.response?.data?.message || fallback;

// ── People and dates ───────────────────────────────────────────────────────────
export const authorName = (author) => author?.displayName || "ACC student";
export const authorLabel = (author) => [authorName(author), author?.rollNo].filter(Boolean).join(" · ");

export function timeAgo(value) {
  if (!value) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return shortDate(value);
}

export const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

// ── Research areas ─────────────────────────────────────────────────────────────
// Areas arrive as names, { researchArea } joins or plain area objects; this turns any of them
// into { id, name }, matching names to the known area list where possible.
export function normalizeAreas(entries, allAreas = []) {
  return (entries ?? []).map((entry) => {
    if (!entry) return null;
    if (typeof entry === "string") {
      const key = entry.toLowerCase().trim();
      return allAreas.find((a) => a.name?.toLowerCase().trim() === key || a.slug?.toLowerCase().trim() === key) || { id: entry, name: entry };
    }
    return entry.researchArea || entry;
  }).filter((a) => a?.name);
}

// Area ids for a resource, whatever shape its areas came in.
export function areaIdsOf(resource, areas) {
  return (resource.researchAreas ?? []).map((ra) => {
    if (typeof ra === "number") return ra;
    if (typeof ra === "string") return areas.find((a) => a.name?.toLowerCase() === ra.toLowerCase() || a.slug === ra)?.id;
    return ra?.researchArea?.id || ra?.id;
  }).filter(Boolean);
}

export const areaNames = (entries) => normalizeAreas(entries).map((a) => a.name);

// ── Positions ──────────────────────────────────────────────────────────────────
const POSITION_TYPE_LABELS = {
  RA: "Research Assistant",
  RA_SHIP: "Research Assistantship",
  INTERNSHIP: "Internship",
  PROJECT: "Project",
  FELLOWSHIP: "Fellowship",
  SUMMER: "Summer Research",
  SUMMER_RESEARCH: "Summer Research",
  THESIS: "Thesis Slot",
  READING_PROJECT: "Reading Project",
  PHD: "PhD Position",
  PHD_ASSIST: "PhD Assistantship",
  OTHER: "Other",
};
export const positionTypeLabel = (type) => (type ? POSITION_TYPE_LABELS[type] || type.replaceAll("_", " ") : "");

export const POSITION_TYPES = [
  { value: "", label: "All types" },
  { value: "RA", label: "Research Assistant" },
  { value: "INTERNSHIP", label: "Internship" },
  { value: "PROJECT", label: "Project" },
  { value: "FELLOWSHIP", label: "Fellowship" },
];

export const POSITION_SORTS = [
  { value: "deadline", label: "Deadline (soonest)" },
  { value: "newest", label: "Newest" },
  { value: "department", label: "Department (A–Z)" },
];

// A position is open while it is active and its deadline hasn't passed.
export const isOpenPosition = (position) =>
  position.isActive !== false && (!position.deadline || new Date(position.deadline).getTime() >= Date.now());

// Whole days until a deadline (negative once passed), or null without one.
export function daysLeft(deadline) {
  if (!deadline) return null;
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
}

// A short urgency tag for deadlines within a week (or passed), else null.
export function deadlineTag(deadline) {
  const days = daysLeft(deadline);
  if (days === null || days > 7) return null;
  if (days < 0) return { label: "Closed", tone: "bg-slate-100 text-slate-600" };
  if (days === 0) return { label: "Closes today", tone: "bg-rose-50 text-rose-700" };
  return { label: `${days} day${days === 1 ? "" : "s"} left`, tone: days <= 2 ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700" };
}

// ── Experiences ────────────────────────────────────────────────────────────────
export const EXPERIENCE_TYPES = [
  { value: "INTERNSHIP", label: "Internship" },
  { value: "THESIS", label: "Thesis" },
  { value: "RA", label: "RA" },
  { value: "INDEPENDENT_PROJECT", label: "Independent project" },
  { value: "COURSE_PROJECT", label: "Course project" },
  { value: "OTHER", label: "Other" },
];
export const experienceTypeLabel = (type) =>
  EXPERIENCE_TYPES.find((t) => t.value === type)?.label || type?.replaceAll("_", " ") || "";

// The guide line on an experience: an internal faculty member, an external mentor, or just
// the department when there was no guide.
export function guideOf(experience) {
  if (experience.externalGuideName) {
    return { label: [experience.externalGuideName, experience.externalGuideAffiliation].filter(Boolean).join(", "), external: true };
  }
  if (experience.faculty?.name) return { label: experience.faculty.name, external: false };
  return null;
}

// ── Resources ──────────────────────────────────────────────────────────────────
export const RESOURCE_CATEGORIES = [
  { value: "GUIDE", label: "Guide", long: "Guide / tutorial" },
  { value: "SOP_WRITING", label: "SOP writing", long: "SOP writing" },
  { value: "LOR", label: "LOR", long: "Letter of recommendation" },
  { value: "COLD_EMAILING", label: "Cold email", long: "Cold email templates" },
];
export const resourceCategoryLabel = (type) =>
  RESOURCE_CATEGORIES.find((c) => c.value === type)?.label ||
  (type ? type.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) : "Resource");

export const RESOURCE_FORMATS = [
  { value: "", label: "All formats" },
  { value: "link", label: "Links" },
  { value: "pdf", label: "PDF" },
  { value: "docx", label: "Word" },
];

export const RESOURCE_SORTS = [
  { value: "newest", label: "Newest" },
  { value: "most_viewed", label: "Most viewed" },
  { value: "most_downloaded", label: "Most downloaded" },
];

// "pdf" | "docx" | "pptx" | "file" | "link", from the stored format, extension or MIME type.
export function resourceFormat(resource) {
  if (resource.format) return resource.format;
  const ext = resource.filePath?.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf" || resource.mimeType?.includes("pdf")) return "pdf";
  if (ext === "docx" || ext === "doc" || resource.mimeType?.includes("word")) return "docx";
  if (ext === "pptx" || ext === "ppt") return "pptx";
  return resource.filePath ? "file" : "link";
}

export const FORMAT_LABELS = { pdf: "PDF", docx: "Word", pptx: "Slides", file: "File", link: "Link" };

export const STATUS_TONES = {
  APPROVED: "bg-emerald-50 text-emerald-700",
  PUBLISHED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-rose-50 text-rose-700",
  PENDING: "bg-amber-50 text-amber-700",
  PENDING_REVIEW: "bg-amber-50 text-amber-700",
};
export const statusLabel = (status) =>
  ({ PENDING_REVIEW: "Pending review", PENDING: "Pending review", APPROVED: "Approved", REJECTED: "Rejected" })[status] || status;

export const DEPARTMENT_SUGGESTIONS = [
  "Computer Science & Engineering",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Chemical Engineering",
  "Civil & Environmental Engineering",
  "Metallurgical & Materials Engineering",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Humanities & Social Sciences",
];

// Initials for a person, ignoring titles like "Dr." and "Prof.".
export function initials(name) {
  const parts = (name || "").trim().replace(/^(Dr\.?|Prof\.?|Mr\.?|Ms\.?|Mrs\.?|Miss|Mx\.?)\s+/i, "").split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
