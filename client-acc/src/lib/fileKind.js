// What kind of file a stored path or URL points to, for small file-type badges.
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

// The stored file name without folders or upload prefixes like "1712345678-".
export function fileName(filePath = "") {
  const last = filePath.split("?")[0].split("/").pop() || "";
  let decoded = last;
  try {
    decoded = decodeURIComponent(last);
  } catch {
    // A literal "%" in the name (e.g. "100% attendance.pdf") is not an escape; keep it as is.
  }
  return decoded.replace(/^\d{10,}[-_]/, "");
}

export const FILE_KIND_STYLES = {
  PDF: "bg-rose-50 text-rose-700 border-rose-100",
  PPT: "bg-orange-50 text-orange-700 border-orange-100",
  DOC: "bg-blue-50 text-blue-700 border-blue-100",
  XLS: "bg-emerald-50 text-emerald-700 border-emerald-100",
  ZIP: "bg-amber-50 text-amber-700 border-amber-100",
  VIDEO: "bg-violet-50 text-violet-700 border-violet-100",
  IMG: "bg-pink-50 text-pink-700 border-pink-100",
  LINK: "bg-sky-50 text-sky-700 border-sky-100",
  FILE: "bg-slate-50 text-slate-600 border-slate-200",
};
