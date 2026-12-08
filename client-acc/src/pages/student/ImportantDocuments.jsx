import { useContext, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ExternalLink, FileText, Link2, Pin, Search, X } from "lucide-react";
import AuthContext from "../../context/auth/authContext";
import { documentsApi } from "../../api/documentsApi";
import {
  BRANCHES,
  DOCUMENT_CATEGORIES,
  PROGRAMS,
  audienceLabel,
  categoryLabel,
  recentBatches,
} from "../../config/academics";
import { Pager, Skeleton, cardClass, outlineButton, tabClass, tabOff, tabOn } from "../admin/careers/components/ui";

const PAGE_SIZE = 20;
const FILTER_KEYS = ["program", "branch", "batch"];
const selectClass =
  "rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] text-slate-700 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)] cursor-pointer";
const shortDate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

// Important Documents: curricula, calendars, holiday lists, timetables and application formats.
// Everyone sees every document. Search covers the whole section; the tabs and selects only narrow it.
// All of it lives in the URL so a filtered view can be shared.
export default function ImportantDocuments() {
  const { user } = useContext(AuthContext);
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const program = params.get("program") || "";
  const branch = params.get("branch") || "";
  const batch = params.get("batch") || "";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [search, setSearch] = useState(q);
  const [docs, setDocs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Updates some URL parameters; any change other than the page goes back to page 1.
  const update = (changes) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
      if (!("page" in changes)) next.delete("page");
      return next;
    }, { replace: true });
  };

  // Debounced search. A search always covers every category.
  useEffect(() => {
    const term = search.trim();
    if (term === q) return undefined;
    const timer = setTimeout(() => update(term ? { q: term, category: "" } : { q: "" }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Keep the box in step when the URL changes (back button, clear filters).
  useEffect(() => { setSearch(q); }, [q]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    documentsApi
      .list({ q: q || undefined, category: category || undefined, program: program || undefined, branch: branch || undefined, batch: batch || undefined, page, limit: PAGE_SIZE }, controller.signal)
      .then((res) => {
        setDocs(res?.data ?? []);
        setTotal(res?.pagination?.total ?? 0);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.response?.data?.message || "Couldn't load documents.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [q, category, program, branch, batch, page]);

  const hasMine = Boolean(user?.program || user?.branchName || user?.admissionYear);
  const filtered = FILTER_KEYS.some((key) => params.get(key)) || q || category;
  const applyMine = () =>
    update({ program: user?.program || "", branch: user?.branchName || "", batch: user?.admissionYear ? String(user.admissionYear) : "" });

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Important documents</h1>
        <p className="mt-1 text-[13px] text-slate-500">
          Curricula, academic calendars, holiday lists, timetables and application formats in one place.
        </p>
      </header>

      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search all documents by title"
          aria-label="Search all documents"
          className="w-full rounded-md border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Document category">
        {[{ value: "", label: "All" }, ...DOCUMENT_CATEGORIES].map((c) => (
          <button
            key={c.value || "all"}
            type="button"
            role="tab"
            aria-selected={category === c.value}
            onClick={() => update({ category: c.value })}
            className={`${tabClass} ${category === c.value ? tabOn : tabOff}`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select value={program} onChange={(e) => update({ program: e.target.value })} aria-label="Programme" className={selectClass}>
          <option value="">All programmes</option>
          {PROGRAMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
        <select value={branch} onChange={(e) => update({ branch: e.target.value })} aria-label="Branch" className={selectClass}>
          <option value="">All branches</option>
          {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select value={batch} onChange={(e) => update({ batch: e.target.value })} aria-label="Batch" className={selectClass}>
          <option value="">All batches</option>
          {recentBatches().map((y) => <option key={y} value={y}>{y} batch</option>)}
        </select>
        {hasMine && (
          <button type="button" onClick={applyMine} className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-[var(--color-secondary)] hover:bg-blue-50 cursor-pointer">
            My branch
          </button>
        )}
        {filtered && (
          <button
            type="button"
            onClick={() => { setSearch(""); setParams({}, { replace: true }); }}
            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X size={13} aria-hidden="true" /> Clear
          </button>
        )}
        {!loading && !error && (
          <span className="ml-auto text-xs text-slate-500">{total} {total === 1 ? "document" : "documents"}</span>
        )}
      </div>

      {error ? (
        <div className={`${cardClass} p-8 text-center text-sm text-rose-600`}>{error}</div>
      ) : loading && docs.length === 0 ? (
        <Skeleton rows={6} />
      ) : docs.length === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <FileText size={28} className="mx-auto text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            {filtered ? "No documents match these filters." : "No documents yet."}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {filtered ? "Try another search or clear the filters." : "The council will add curricula, calendars and formats here."}
          </p>
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <ul className={`divide-y divide-slate-100 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {docs.map((doc) => {
              const href = doc.fileURL || doc.externalUrl;
              return (
                <li key={doc.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {doc.isPinned && <Pin size={13} className="shrink-0 text-amber-500" aria-label="Pinned" />}
                      <p className="truncate text-sm font-medium text-slate-900">{doc.title}</p>
                    </div>
                    {doc.description && <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{doc.description}</p>}
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      {!category && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">{categoryLabel(doc.category)}</span>
                      )}
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 font-medium text-blue-700">{audienceLabel(doc)}</span>
                      <span className="text-slate-400">Updated {shortDate(doc.updatedAt)}</span>
                    </div>
                  </div>
                  {href && (
                    <a href={href} target="_blank" rel="noopener noreferrer" className={`${outlineButton} self-start sm:self-center`}>
                      {doc.fileURL ? <ExternalLink size={14} aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />}
                      Open
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          {total > PAGE_SIZE && (
            <Pager
              page={page}
              setPage={(fn) => update({ page: String(typeof fn === "function" ? fn(page) : fn) })}
              hasMore={page * PAGE_SIZE < total}
              loading={loading}
            />
          )}
        </div>
      )}
    </div>
  );
}
