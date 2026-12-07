// A generated logo tile for a company (we don't store logos): its initials on a soft colour that is
// always the same for the same name.
const TONES = [
  "bg-blue-50 text-blue-700 border-blue-100",
  "bg-violet-50 text-violet-700 border-violet-100",
  "bg-teal-50 text-teal-700 border-teal-100",
  "bg-amber-50 text-amber-700 border-amber-100",
  "bg-rose-50 text-rose-700 border-rose-100",
  "bg-emerald-50 text-emerald-700 border-emerald-100",
  "bg-sky-50 text-sky-700 border-sky-100",
  "bg-orange-50 text-orange-700 border-orange-100",
];

const initials = (name = "") =>
  name.replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

function hash(text) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)) | 0;
  return Math.abs(h);
}

export default function CompanyLogo({ name, className = "h-11 w-11 text-sm" }) {
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-lg border font-semibold ${TONES[hash(name || "") % TONES.length]} ${className}`}>
      {initials(name)}
    </span>
  );
}
