// Course resource categories (the backend's ResourceType enum), in display order.
// `label` is the full name; `short` is used on chips and file rows.
export const RESOURCE_TYPES = [
  { key: "LECTURE_SLIDE", label: "Lecture Slides", short: "Slides" },
  { key: "NOTES", label: "Lecture Notes", short: "Notes" },
  { key: "PYQ", label: "Previous Year Questions", short: "PYQs" },
  { key: "TUTORIAL", label: "Tutorials", short: "Tutorials" },
  { key: "ASSIGNMENT", label: "Assignments", short: "Assignments" },
  { key: "BOOK", label: "Reference Books", short: "Books" },
  { key: "LAB_MANUAL", label: "Lab Manual", short: "Lab manual" },
  { key: "LAB_ASSIGNMENT", label: "Lab Assignments", short: "Lab assignments" },
  { key: "PROJECT", label: "Project Guidelines", short: "Projects" },
  { key: "SYLLABUS", label: "Syllabus", short: "Syllabus" },
  { key: "QUESTION_BANK", label: "Question Bank", short: "Question bank" },
  { key: "VIDEO_LECTURE", label: "Video Lectures", short: "Videos" },
  { key: "TIME_TABLE", label: "Time Table", short: "Time table" },
  { key: "OTHER", label: "Other Resources", short: "Other" },
];

const BY_KEY = Object.fromEntries(RESOURCE_TYPES.map((type) => [type.key, type]));
const prettify = (key = "") => key.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export const isResourceType = (key) => Object.hasOwn(BY_KEY, key);
export const getResourceLabel = (key) => BY_KEY[key]?.label || prettify(key);
export const getResourceShortLabel = (key) => BY_KEY[key]?.short || prettify(key);

// The file badge for a resource, from its stored path's extension.
const KINDS = [
  { kind: "PDF", ext: ["pdf"] },
  { kind: "PPT", ext: ["ppt", "pptx", "key", "odp"] },
  { kind: "DOC", ext: ["doc", "docx", "odt", "rtf", "txt", "md"] },
  { kind: "XLS", ext: ["xls", "xlsx", "csv", "ods"] },
  { kind: "ZIP", ext: ["zip", "rar", "7z", "tar", "gz"] },
  { kind: "VIDEO", ext: ["mp4", "mkv", "webm", "mov", "avi"] },
  { kind: "IMG", ext: ["png", "jpg", "jpeg", "webp", "gif", "svg"] },
];

export function fileKind(filePath = "") {
  if (/^https?:\/\//i.test(filePath)) return "LINK";
  const ext = filePath.split("?")[0].split(".").pop()?.toLowerCase();
  return KINDS.find((entry) => entry.ext.includes(ext))?.kind || "FILE";
}
