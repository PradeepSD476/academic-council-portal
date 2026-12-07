import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Landmark, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { financeVaultApi } from "../../api/financeVaultApi";
import DraftInput from "../Careers/components/DraftInput";
import ScholarshipCard from "./components/ScholarshipCard";
import { BRANCHES, CATEGORIES, GENDERS, SOCIAL_CATEGORIES, category } from "./financeVault";

const PAGE_SIZE = 10;
const NO_FILTERS = { category: "", subCategory: "", state: "", gender: "", income: "", branch: "", activeStatus: "" };

const field = "rounded-md border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]";
const chip = (active) => `shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${active
  ? "bg-slate-900 text-white"
  : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"}`;

// Finance Vault: scholarships, fee waivers, loans and other financial support, with filters.
export default function FinanceVault() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    financeVaultApi.list({ page, limit: PAGE_SIZE, search: query, ...filters }, controller.signal)
      .then((data) => setResult({ data: data.data || [], total: data.total || 0, totalPages: data.totalPages || 1 }))
      .catch(() => { if (!controller.signal.aborted) setError("Couldn't load opportunities. Please try again."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, query, filters, attempt]);

  // Every filter change starts again from the first page.
  const setFilter = (name, value) => {
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  };
  const search = (value) => { setQuery(value.trim()); setPage(1); };
  const clearAll = () => { setFilters(NO_FILTERS); setQuery(""); setPage(1); };

  const drawerCount = ["subCategory", "gender", "state", "income"].filter((k) => filters[k]).length;
  const tags = [
    filters.branch && { key: "branch", label: `Branch: ${filters.branch}` },
    filters.activeStatus && { key: "activeStatus", label: filters.activeStatus === "true" ? "Open only" : "Closed only" },
    filters.subCategory && { key: "subCategory", label: `Category: ${filters.subCategory}` },
    filters.gender && { key: "gender", label: `Gender: ${filters.gender.toLowerCase()}` },
    filters.state && { key: "state", label: `State: ${filters.state}` },
    filters.income && { key: "income", label: `Income up to ${filters.income}` },
    query && { key: "query", label: `"${query}"` },
  ].filter(Boolean);
  const removeTag = (key) => (key === "query" ? search("") : setFilter(key, ""));

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Finance Vault</h1>
        <p className="mt-1 text-[13px] text-slate-500">Scholarships, fee waivers, financial assistance and education loans for IIT Patna students.</p>
      </header>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Type of support">
        <button type="button" aria-pressed={!filters.category} onClick={() => setFilter("category", "")} className={chip(!filters.category)}>All</button>
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" aria-pressed={filters.category === c.id} onClick={() => setFilter("category", c.id)} className={chip(filters.category === c.id)}>
            {c.plural}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 md:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search opportunities</span>
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <DraftInput type="search" value={query} onCommit={search} placeholder="Search by title, provider or keyword" maxLength={100} className={`${field} w-full pl-9`} />
        </label>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Branch" value={filters.branch} onChange={(e) => setFilter("branch", e.target.value)} className={`${field} cursor-pointer`}>
            <option value="">All branches</option>
            {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select aria-label="Status" value={filters.activeStatus} onChange={(e) => setFilter("activeStatus", e.target.value)} className={`${field} cursor-pointer`}>
            <option value="">Open and closed</option>
            <option value="true">Open only</option>
            <option value="false">Closed only</option>
          </select>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-[13px] font-medium cursor-pointer ${drawerCount
              ? "border-[var(--color-secondary)] bg-[var(--color-secondary)]/10 text-[var(--color-secondary)]"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            More filters{drawerCount > 0 && ` (${drawerCount})`}
          </button>
        </div>
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {tags.map((tag) => (
            <span key={tag.key} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white py-0.5 pl-2.5 pr-1 text-xs text-slate-700">
              {tag.label}
              <button type="button" onClick={() => removeTag(tag.key)} aria-label={`Remove ${tag.label}`} className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer">
                <X size={12} aria-hidden="true" />
              </button>
            </span>
          ))}
          <button type="button" onClick={clearAll} className="text-xs font-medium text-[var(--color-secondary)] hover:underline cursor-pointer">Clear all</button>
        </div>
      )}

      <p className="text-[13px] text-slate-500" aria-live="polite">
        {loading ? "Loading…" : `${result.total} ${result.total === 1 ? "opportunity" : "opportunities"}${filters.category ? ` · ${category(filters.category).plural}` : ""}`}
      </p>

      {error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-white p-4 text-[13px] text-rose-700">
          {error}
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="ml-3 font-semibold underline cursor-pointer">Retry</button>
        </div>
      ) : loading && result.data.length === 0 ? (
        <div className="grid gap-4 md:grid-cols-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />)}
        </div>
      ) : result.data.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <Landmark size={28} className="mx-auto mb-3 text-slate-300" aria-hidden="true" />
          <p className="text-[13px] font-semibold text-slate-900">No opportunities match.</p>
          <p className="mt-1 text-[13px] text-slate-500">Try fewer filters or a different search.</p>
          {(tags.length > 0 || filters.category) && (
            <button type="button" onClick={clearAll} className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
              <RotateCcw size={13} aria-hidden="true" /> Clear filters
            </button>
          )}
        </div>
      ) : (
        <ul className={`grid gap-4 md:grid-cols-2 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          {result.data.map((s) => <li key={s.id}><ScholarshipCard scholarship={s} /></li>)}
        </ul>
      )}

      {result.totalPages > 1 && !error && (
        <nav aria-label="Pages" className="flex items-center justify-between pt-2 text-[13px] text-slate-500">
          <PagerButton disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={14} aria-hidden="true" /> Previous</PagerButton>
          <span>Page {page} of {result.totalPages}</span>
          <PagerButton disabled={page >= result.totalPages || loading} onClick={() => setPage((p) => p + 1)}>Next <ChevronRight size={14} aria-hidden="true" /></PagerButton>
        </nav>
      )}

      {drawerOpen && <FiltersDrawer filters={filters} onChange={setFilter} onClear={clearAll} onClose={() => setDrawerOpen(false)} total={result.total} />}
    </div>
  );
}

function PagerButton({ children, ...props }) {
  return (
    <button type="button" {...props} className="flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">
      {children}
    </button>
  );
}

// The less common filters, in a side panel.
function FiltersDrawer({ filters, onChange, onClear, onClose, total }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-black/30" role="dialog" aria-modal="true" aria-labelledby="finance-filters-title" onClick={onClose}>
      <div className="flex h-full w-full max-w-sm flex-col bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="finance-filters-title" className="text-base font-semibold text-slate-900">More filters</h2>
          <button type="button" onClick={onClose} aria-label="Close filters" className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <ChipGroup label="Social category" value={filters.subCategory} onChange={(v) => onChange("subCategory", v)}
            options={[{ value: "", label: "Any" }, ...SOCIAL_CATEGORIES.map((c) => ({ value: c, label: c }))]} />
          <ChipGroup label="Gender" value={filters.gender} onChange={(v) => onChange("gender", v)} options={GENDERS} />
          <div className="space-y-1.5">
            <label htmlFor="finance-state" className="block text-[13px] font-medium text-slate-700">State / domicile</label>
            <DraftInput id="finance-state" value={filters.state} onCommit={(v) => onChange("state", v.trim())} placeholder="e.g. Bihar, Uttar Pradesh" maxLength={60} className={`${field} w-full`} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="finance-income" className="block text-[13px] font-medium text-slate-700">Family income (per year)</label>
            <DraftInput id="finance-income" value={filters.income} onCommit={(v) => onChange("income", v.trim())} placeholder="e.g. 800000 or 8 LPA" maxLength={30} className={`${field} w-full`} />
          </div>
        </div>

        <div className="flex gap-2 border-t border-slate-200 px-5 py-4">
          <button type="button" onClick={onClear} className="rounded-md border border-slate-200 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">Reset</button>
          <button type="button" onClick={onClose} className="flex-1 rounded-md bg-[var(--color-secondary)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 cursor-pointer">
            Show {total} {total === 1 ? "result" : "results"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ChipGroup({ label, value, options, onChange }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-[13px] font-medium text-slate-700">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button key={o.value || "any"} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className={chip(value === o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
