import { useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { researchVaultApi } from "../../../api/researchVaultApi";
import { FollowButton } from "../components/common";
import { CARD, INPUT, PRIMARY } from "../components/ui";
import { errorMessage, facultyPath, listOf } from "../researchVault";

const PROJECT_TYPES = [
  { value: "", label: "Any project type" },
  { value: "SUMMER_RESEARCH", label: "Summer research" },
  { value: "THESIS", label: "Thesis" },
  { value: "READING_PROJECT", label: "Reading project" },
  { value: "RA_SHIP", label: "Research assistantship" },
];

// Suggests faculty from a student's interests, ranked by research-area fit, department and
// open positions.
export default function MatchPanel({ follows }) {
  const [interest, setInterest] = useState({ department: "", subArea: "", projectType: "" });
  const [matches, setMatches] = useState(null);
  const [busy, setBusy] = useState(false);
  const empty = !interest.department.trim() && !interest.subArea.trim() && !interest.projectType;
  const set = (key) => (e) => setInterest((v) => ({ ...v, [key]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      setMatches(listOf(await researchVaultApi.matchInterest(interest)));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="match-title" className={`${CARD} p-5`}>
      <h2 id="match-title" className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
        <Sparkles size={16} className="text-[var(--color-secondary)]" aria-hidden="true" /> Find a research match
      </h2>
      <p className="mt-1 text-[13px] leading-relaxed text-slate-500">Tell us what interests you and we'll suggest faculty to reach out to.</p>

      <form onSubmit={submit} className="mt-4 space-y-2.5">
        <input value={interest.department} onChange={set("department")} placeholder="Department, e.g. Electrical" aria-label="Preferred department" className={INPUT} />
        <input value={interest.subArea} onChange={set("subArea")} placeholder="Topic, e.g. robotics" aria-label="Research topic" className={INPUT} />
        <select value={interest.projectType} onChange={set("projectType")} aria-label="Project type" className={`${INPUT} cursor-pointer`}>
          {PROJECT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <button type="submit" disabled={busy || empty} className={`${PRIMARY} w-full`}>{busy ? "Finding matches…" : "Find matches"}</button>
      </form>

      {matches && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-500">
            {matches.length ? `${matches.length} suggested, best fit first` : "No close matches. Try a broader department or topic."}
          </p>
          <ul className="mt-1 divide-y divide-slate-100">
            {matches.map((m) => (
              <li key={m.id} className="py-3">
                <div className="flex items-start justify-between gap-2">
                  <Link to={facultyPath(m.id)} className="min-w-0 text-[13px] font-semibold leading-snug text-slate-900 hover:text-[var(--color-secondary)]">{m.name}</Link>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">{m.matchScore}% fit</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{m.department || m.designation || "Faculty"}</p>
                {m.matchReasons?.length > 0 && <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{m.matchReasons.join(" · ")}</p>}
                <div className="mt-2 flex items-center gap-3">
                  <FollowButton following={follows.isFollowingFaculty(m.id)} name={m.name} onClick={() => follows.follow("faculty", m.id, m.name)} />
                  {m.email && <a href={`mailto:${m.email}`} className="text-xs font-medium text-[var(--color-secondary)] hover:underline">Email</a>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
