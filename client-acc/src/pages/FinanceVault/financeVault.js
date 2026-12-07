// Shared labels and formatting for Finance Vault opportunities.

export const CATEGORIES = [
  { id: "SCHOLARSHIP", label: "Scholarship", plural: "Scholarships", tone: "bg-blue-50 text-blue-700" },
  { id: "FEE_WAIVER", label: "Fee waiver", plural: "Fee waivers", tone: "bg-emerald-50 text-emerald-700" },
  { id: "EDUCATION_LOAN", label: "Education loan", plural: "Education loans", tone: "bg-amber-50 text-amber-700" },
  { id: "FINANCIAL_ASSISTANCE", label: "Financial assistance", plural: "Financial assistance", tone: "bg-violet-50 text-violet-700" },
  { id: "GRANT", label: "Grant", plural: "Grants", tone: "bg-sky-50 text-sky-700" },
  { id: "FEE_REIMBURSEMENT", label: "Fee reimbursement", plural: "Fee reimbursement", tone: "bg-teal-50 text-teal-700" },
  { id: "OTHER", label: "Other", plural: "Other", tone: "bg-slate-100 text-slate-600" },
];

export const category = (id) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

export const BRANCHES = ["CSE", "ECE", "EE", "ME", "CE", "AI", "MNC", "MME", "CBE", "EP", "ES"];
export const SOCIAL_CATEGORIES = ["SC", "ST", "OBC", "EWS", "PwD", "General"];
export const GENDERS = [
  { value: "", label: "Any" },
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
];

const GENDER_LABELS = { MALE: "Male students", FEMALE: "Female students" };
export const genderLabel = (value) => GENDER_LABELS[value] ?? "All students";

// "12 Mar 2027", or null when there is no deadline.
export const deadlineText = (date) =>
  date ? new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : null;

export const detailPath = (id) => `/dashboard/finance-vault/${id}`;
