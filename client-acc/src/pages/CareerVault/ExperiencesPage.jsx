import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, PenSquare, Search } from "lucide-react";
import AuthContext from "../../context/auth/authContext";
import { useCareersStatus } from "../../hooks/useCareersStatus";
import CareerVaultTabs from "../Careers/components/CareerVaultTabs";
import ExperienceRow from "./ExperienceRow";
import { DOMAINS, fetchExperiences, useExperienceActions } from "./experiences";

const PAGE_SIZE = 20;

// Career Vault home: seniors' interview and internship experiences as a discussion list.
export default function ExperiencesPage() {
  const { user } = useContext(AuthContext);
  const careers = useCareersStatus(user?.id);
  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState("All");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [shown, setShown] = useState(PAGE_SIZE);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchExperiences()
      .then((list) => { if (!cancelled) setExperiences(list); })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || "Couldn't load experiences."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [attempt]);

  const update = useCallback((id, change) => {
    setExperiences((list) => list.map((post) => (post.id === id ? change(post) : post)));
  }, []);
  const actions = useExperienceActions(update, user?.id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return experiences.filter((post) =>
      (!bookmarkedOnly || post.isBookmarked) &&
      (domain === "All" || (post.domain || "").toLowerCase() === domain.toLowerCase()) &&
      (!q || post.title?.toLowerCase().includes(q) || post.authorName.toLowerCase().includes(q) || post.company?.name?.toLowerCase().includes(q)),
    );
  }, [experiences, query, domain, bookmarkedOnly]);

  // A new filter starts from the top of the list again.
  const filterBy = (setter) => (value) => { setter(value); setShown(PAGE_SIZE); };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Career Vault</h1>
          <p className="mt-1 text-[13px] text-slate-500">Interview and internship experiences shared by seniors and alumni.</p>
        </div>
        <Link
          to="/dashboard/career-vault/share"
          className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-secondary)] px-3.5 py-2 text-[13px] font-semibold text-white hover:opacity-90"
        >
          <PenSquare size={14} aria-hidden="true" />
          Share experience
        </Link>
      </header>

      {careers.enabled && <CareerVaultTabs />}

      <div className="space-y-3">
        <div className="flex gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Search experiences</span>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => filterBy(setQuery)(e.target.value)}
              placeholder="Search by title, company or author"
              className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-[13px] text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]"
            />
          </label>
          <button
            type="button"
            onClick={() => filterBy(setBookmarkedOnly)(!bookmarkedOnly)}
            aria-pressed={bookmarkedOnly}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium cursor-pointer ${bookmarkedOnly
              ? "border-[var(--color-secondary)] bg-[var(--color-secondary)]/10 text-[var(--color-secondary)]"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}
          >
            <Bookmark size={14} fill={bookmarkedOnly ? "currentColor" : "none"} aria-hidden="true" />
            <span className="hidden sm:inline">Bookmarked</span>
          </button>
        </div>

        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by domain">
          {["All", ...DOMAINS].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => filterBy(setDomain)(value)}
              aria-pressed={domain === value}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${domain === value
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"}`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div role="alert" className="rounded-lg border border-rose-200 bg-white p-4 text-[13px] text-rose-700">
          {error}
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="ml-3 font-semibold underline cursor-pointer">Retry</button>
        </div>
      ) : loading ? (
        <ListSkeleton />
      ) : filtered.length === 0 ? (
        <p className="border-y border-slate-200 py-14 text-center text-[13px] text-slate-500">
          {experiences.length === 0 ? "No experiences shared yet. Be the first!" : "No experiences match these filters."}
        </p>
      ) : (
        <section aria-label="Experiences" className="border-t border-slate-200">
          {filtered.slice(0, shown).map((post) => (
            <ExperienceRow
              key={post.id}
              experience={post}
              me={user}
              liked={post.likedBy.includes(user?.id)}
              showCompany={careers.enabled}
              onLike={actions.like}
              onBookmark={actions.bookmark}
            />
          ))}
        </section>
      )}

      {!loading && filtered.length > shown && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE_SIZE)}
            className="rounded-md border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Show more ({filtered.length - shown} left)
          </button>
        </div>
      )}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="border-t border-slate-200" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex gap-3 border-b border-slate-200 py-4">
          <div className="h-8 w-8 animate-pulse rounded-full bg-slate-100" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}
