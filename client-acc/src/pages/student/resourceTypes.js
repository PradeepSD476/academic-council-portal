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
