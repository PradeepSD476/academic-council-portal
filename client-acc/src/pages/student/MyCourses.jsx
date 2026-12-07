import { useContext, useEffect, useMemo, useState } from "react";
import { Outlet, useParams } from "react-router-dom";
import { BookOpen, Search } from "lucide-react";
import AuthContext from "../../context/auth/authContext";
import { profileApi } from "../../api/profileApi";
import CourseCard, { CourseCardSkeleton } from "./courses/CourseCard";

const matches = (course, query) =>
  [course.name, course.courseCode, course.instructor].some((field) => field?.toLowerCase().includes(query));

export default function MyCourses() {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    profileApi.courses(controller.signal)
      .then((data) => setCourses(data ?? []))
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.response?.data?.message || "Unable to load your courses.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);

  const query = search.trim().toLowerCase();
  const visible = useMemo(() => (query ? courses.filter((course) => matches(course, query)) : courses), [courses, query]);

  // A selected course renders its resources (nested routes) instead of the list.
  if (id) return <Outlet />;

  const reload = () => { setError(""); setLoading(true); setRetry((value) => value + 1); };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">My Courses</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            {loading ? "Loading your courses…" : `${courses.length} ${courses.length === 1 ? "course" : "courses"}`}
            {user?.branchName && <> · {user.branchName}</>}
          </p>
        </div>
        <label className="relative block sm:w-72">
          <span className="sr-only">Search courses</span>
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, code or instructor"
            className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-[13px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </label>
      </header>

      {error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-white p-4 text-[13px] text-rose-700">
          {error}
          <button type="button" onClick={reload} className="ml-3 font-semibold underline cursor-pointer">Retry</button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading courses">
          {Array.from({ length: 6 }, (_, index) => <CourseCardSkeleton key={index} />)}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState searching={Boolean(query)} />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((course) => <CourseCard key={course.id} course={course} />)}
        </div>
      )}
    </div>
  );
}

function EmptyState({ searching }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
      <BookOpen size={28} className="mb-3 text-slate-400" aria-hidden="true" />
      <p className="text-[13px] font-medium text-slate-900">{searching ? "No courses match your search." : "No courses yet."}</p>
      <p className="mt-1 text-xs text-slate-500">
        {searching ? "Try the course name, code or instructor." : "Courses appear here for your branch, programme and academic year."}
      </p>
    </div>
  );
}
