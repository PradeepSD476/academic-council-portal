import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ChevronLeft, Search } from "lucide-react";
import { coursesApi } from "../../../api/coursesApi";
import { RESOURCE_TYPES, getResourceLabel, isResourceType } from "../resourceTypes";
import CourseHeader, { CourseHeaderSkeleton } from "./CourseHeader";
import ResourceList, { EmptyFiles, ResourceListSkeleton } from "./ResourceList";

const PAGE_SIZE = 20;

// One course: cover banner, category chips with counts, and the course's files.
// /dashboard/courses/:id shows every file; /dashboard/courses/:id/:key shows one category.
export default function CoursePage() {
  const { id, key } = useParams();
  const type = isResourceType(key) ? key : null;
  const base = `/dashboard/courses/${id}`;
  const [course, setCourse] = useState({ status: "loading", data: null });
  const [counts, setCounts] = useState({});
  const [search, setSearch] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const failed = (err) => !controller.signal.aborted && err;
    coursesApi.get(id, controller.signal)
      .then((data) => setCourse({ status: "ready", data }))
      .catch((err) => {
        if (failed(err)) setCourse({ status: err.response?.status === 404 ? "missing" : "error", data: null });
      });
    coursesApi.resourceCounts(id, controller.signal).then(setCounts).catch(() => {});
    return () => controller.abort();
  }, [id, retry]);

  if (key && !type) return <Navigate to={base} replace />;

  if (course.status === "missing") {
    return (
      <div className="space-y-4">
        <BackLink />
        <EmptyFiles message="Course not found." hint="It may have been removed. Go back to My Courses to pick another." />
      </div>
    );
  }
  if (course.status === "error") {
    return (
      <div className="space-y-4">
        <BackLink />
        <div role="alert" className="rounded-xl border border-rose-200 bg-white p-4 text-[13px] text-rose-700">
          Unable to load this course.
          <button type="button" onClick={() => { setCourse({ status: "loading", data: null }); setRetry((v) => v + 1); }} className="ml-3 font-semibold underline cursor-pointer">Retry</button>
        </div>
      </div>
    );
  }

  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const chips = RESOURCE_TYPES.filter(({ key: k }) => counts[k] > 0 || k === type);

  return (
    <div className="space-y-6">
      <BackLink />
      {course.status === "ready" ? <CourseHeader course={course.data} /> : <CourseHeaderSkeleton />}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="File categories" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <Chip to={base} active={!type} label="All" count={total} />
          {chips.map(({ key: k, short }) => (
            <Chip key={k} to={`${base}/${k}`} active={type === k} label={short} count={counts[k] ?? 0} />
          ))}
        </nav>
        <label className="relative block shrink-0 sm:w-60">
          <span className="sr-only">Search files</span>
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search files"
            className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-[13px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </label>
      </div>

      {/* Keyed so changing course or category starts a fresh list. */}
      <FileBrowser key={`${id}:${type ?? "ALL"}`} courseId={id} type={type} search={search} />
    </div>
  );
}

function FileBrowser({ courseId, type, search }) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback((pageToLoad, signal) => {
    setLoading(true);
    setError("");
    return coursesApi.resources({ courseId, type, page: pageToLoad, limit: PAGE_SIZE }, signal)
      .then((batch) => {
        setItems((current) => (pageToLoad === 1 ? batch : [...current, ...batch]));
        setHasMore(batch.length === PAGE_SIZE);
      })
      .catch((err) => { if (!signal?.aborted) setError(err.response?.data?.message || "Unable to load files."); })
      .finally(() => { if (!signal?.aborted) setLoading(false); });
  }, [courseId, type]);

  useEffect(() => {
    const controller = new AbortController();
    load(page, controller.signal);
    return () => controller.abort();
  }, [load, page]);

  const query = search.trim().toLowerCase();
  const visible = useMemo(
    () => (query ? items.filter((r) => [r.title, r.description].some((f) => f?.toLowerCase().includes(query))) : items),
    [items, query],
  );

  if (error && items.length === 0) {
    return (
      <div role="alert" className="rounded-xl border border-rose-200 bg-white p-4 text-[13px] text-rose-700">
        {error}
        <button type="button" onClick={() => load(page)} className="ml-3 font-semibold underline cursor-pointer">Retry</button>
      </div>
    );
  }
  if (loading && items.length === 0) return <ResourceListSkeleton />;
  if (items.length === 0) {
    return <EmptyFiles message={type ? `No ${getResourceLabel(type).toLowerCase()} yet.` : "No files in this course yet."} hint="Check back soon, or ask your course representative." />;
  }

  return (
    <div className="space-y-3">
      {visible.length ? (
        <ResourceList resources={visible} showType={!type} />
      ) : (
        <EmptyFiles message="No files match your search." hint={hasMore ? "Only loaded files are searched. Load more to search further." : undefined} />
      )}
      {error && <p role="alert" className="text-center text-xs text-rose-700">{error}</p>}
      {hasMore && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setPage((p) => p + 1)}
            disabled={loading}
            className="rounded-md border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Loading…" : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
}

function Chip({ to, active, label, count }) {
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-medium transition-colors ${
        active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
      }`}
    >
      {label}
      <span className={active ? "text-white/70" : "text-slate-400"}>{count}</span>
    </Link>
  );
}

function BackLink() {
  return (
    <Link to="/dashboard/courses" className="inline-flex items-center gap-1 text-[13px] font-medium text-slate-500 hover:text-slate-900">
      <ChevronLeft size={16} aria-hidden="true" />
      My Courses
    </Link>
  );
}
