import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { BookOpen, Check, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Modal, PageHeader, Pager, Skeleton, cardClass, dangerButton, headClass, iconButton, inputClass, labelClass, outlineButton, primaryButton } from "./careers/components/ui";

const API = `${import.meta.env.VITE_API_URL}/v1/courses`;
const LIMIT = 10;
const BRANCHES = ["AI", "CS", "CB", "EE", "MT", "MC", "CE", "MM", "PH", "CM", "VL", "PC", "ST", "GT", "ES", "ME", "CT", "EC"];
const EMPTY = { courseCode: "", name: "", description: "", credits: "", instructor: "", program: "BTECH", academicYear: "", allowedBranches: [] };

const branchesOf = (course) =>
  Array.isArray(course.allowedBranch) ? course.allowedBranch : Array.isArray(course.allowedBranches) ? course.allowedBranches : [];

// Courses: search, a paged list, and add / edit / delete.
export default function ManageCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async (signal) => {
    setLoading(true);
    try {
      const { data } = await axios.get(API, { params: { page, limit: LIMIT, search: search.trim() || undefined }, withCredentials: true, signal });
      const list = data?.data?.courses || data?.data || [];
      setCourses(list);
      setHasMore(list.length >= LIMIT);
    } catch (error) {
      if (!axios.isCancel(error)) toast.error("Couldn't load courses.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => load(controller.signal), search ? 350 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [load, search]);

  const remove = async () => {
    const target = deleting;
    setDeleting(null);
    try {
      await axios.delete(`${API}/${target.id}`, { withCredentials: true });
      toast.success("Course deleted.");
      load();
    } catch {
      toast.error("Couldn't delete the course.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Courses" subtitle="Add courses and choose which branches can see them.">
        <button type="button" onClick={() => setEditing({})} className={primaryButton}><Plus size={15} aria-hidden="true" /> Add course</button>
      </PageHeader>

      <div className="relative sm:max-w-md">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search code, name or instructor" aria-label="Search courses" className={`${inputClass} pl-9`} />
      </div>

      {loading && courses.length === 0 ? (
        <Skeleton rows={6} />
      ) : courses.length === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <BookOpen size={28} className="mx-auto text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-700">{search ? "No courses match this search." : "No courses yet."}</p>
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className={`hidden grid-cols-[6.5rem_minmax(0,2fr)_minmax(0,1.2fr)_4rem_5rem] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5 md:grid ${headClass}`}>
            <span>Code</span><span>Course</span><span>Branches</span><span>Credits</span><span className="text-right">Actions</span>
          </div>
          <ul className={`divide-y divide-slate-100 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {courses.map((course) => {
              const branches = branchesOf(course);
              return (
                <li key={course.id || course.courseCode} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3 md:grid-cols-[6.5rem_minmax(0,2fr)_minmax(0,1.2fr)_4rem_5rem]">
                  <span className="hidden font-mono text-xs font-medium uppercase text-slate-600 md:block">{course.courseCode}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      <span className="mr-1.5 font-mono text-xs uppercase text-slate-500 md:hidden">{course.courseCode}</span>{course.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">{course.instructor || "No instructor listed"}</p>
                  </div>
                  <p className="order-last col-span-2 truncate text-xs text-slate-500 md:order-none md:col-span-1 md:text-[13px] md:text-slate-600">
                    <span className="md:hidden">Branches: </span>{branches.length ? branches.join(", ") : "All"}
                    <span className="md:hidden"> · {course.credits} credits</span>
                  </p>
                  <p className="hidden text-[13px] text-slate-700 md:block">{course.credits}</p>
                  <div className="flex justify-end gap-0.5">
                    <button type="button" onClick={() => setEditing(course)} aria-label={`Edit ${course.name}`} title="Edit" className={iconButton}><Pencil size={15} aria-hidden="true" /></button>
                    <button type="button" onClick={() => setDeleting(course)} aria-label={`Delete ${course.name}`} title="Delete" className={`${iconButton} hover:bg-rose-50 hover:text-rose-600`}><Trash2 size={15} aria-hidden="true" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pager page={page} setPage={setPage} hasMore={hasMore} loading={loading} />
        </div>
      )}

      {editing && <CourseDialog course={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}

      {deleting && (
        <Modal
          title="Delete this course?"
          onClose={() => setDeleting(null)}
          footer={<>
            <button type="button" onClick={() => setDeleting(null)} className={outlineButton}>Cancel</button>
            <button type="button" onClick={remove} className={dangerButton}><Trash2 size={14} aria-hidden="true" /> Delete</button>
          </>}
        >
          <p className="text-sm text-slate-600">
            <span className="font-medium text-slate-900">{deleting.courseCode} · {deleting.name}</span> will be removed, and students will no longer see it. This can't be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}

function CourseDialog({ course, onClose, onSaved }) {
  const editing = Boolean(course.id);
  const [form, setForm] = useState(editing ? {
    courseCode: course.courseCode,
    name: course.name,
    description: course.description || "",
    credits: course.credits,
    instructor: course.instructor || "",
    program: course.program || "BTECH",
    academicYear: course.academicYear || "",
    allowedBranches: branchesOf(course),
  } : EMPTY);
  const [saving, setSaving] = useState(false);
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });
  const toggleBranch = (b) => setForm({
    ...form,
    allowedBranches: form.allowedBranches.includes(b) ? form.allowedBranches.filter((x) => x !== b) : [...form.allowedBranches, b],
  });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, credits: parseFloat(form.credits), academicYear: parseInt(form.academicYear, 10) };
      if (editing) await axios.patch(`${API}/${course.id}`, payload, { withCredentials: true });
      else await axios.post(API, payload, { withCredentials: true });
      toast.success(editing ? "Course updated." : "Course added.");
      onSaved();
    } catch (error) {
      toast.error(error.response?.data?.message || "Couldn't save the course. Check the fields and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      wide
      title={editing ? "Edit course" : "Add course"}
      onClose={saving ? () => {} : onClose}
      footer={<>
        <button type="button" onClick={onClose} disabled={saving} className={outlineButton}>Cancel</button>
        <button type="submit" form="course-form" disabled={saving} className={primaryButton}>
          {saving && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
          {saving ? "Saving…" : editing ? "Save changes" : "Add course"}
        </button>
      </>}
    >
      <form id="course-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <div>
            <label htmlFor="c-code" className={labelClass}>Code</label>
            <input id="c-code" required value={form.courseCode} onChange={set("courseCode")} placeholder="CS101" className={`${inputClass} uppercase`} />
          </div>
          <div>
            <label htmlFor="c-name" className={labelClass}>Name</label>
            <input id="c-name" required value={form.name} onChange={set("name")} placeholder="Data Structures" className={inputClass} />
          </div>
        </div>
        <div>
          <label htmlFor="c-desc" className={labelClass}>Description <span className="font-normal text-slate-400">(optional)</span></label>
          <textarea id="c-desc" rows={3} value={form.description} onChange={set("description")} placeholder="What the course covers" className={`${inputClass} resize-y`} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="c-inst" className={labelClass}>Instructor</label>
            <input id="c-inst" required value={form.instructor} onChange={set("instructor")} placeholder="Faculty name" className={inputClass} />
          </div>
          <div>
            <label htmlFor="c-cred" className={labelClass}>Credits</label>
            <input id="c-cred" required type="number" step="any" min="0" value={form.credits} onChange={set("credits")} placeholder="4" className={inputClass} />
          </div>
          <div>
            <label htmlFor="c-year" className={labelClass}>Year</label>
            <input id="c-year" required type="number" min="1" max="5" value={form.academicYear} onChange={set("academicYear")} placeholder="1" className={inputClass} />
          </div>
        </div>
        <div>
          <p className={labelClass}>Branches <span className="font-normal text-slate-400">· B.Tech</span></p>
          <div className="flex flex-wrap gap-1.5">
            {BRANCHES.map((b) => {
              const on = form.allowedBranches.includes(b);
              return (
                <button
                  key={b}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleBranch(b)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${on ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
                >
                  {on && <Check size={12} aria-hidden="true" />}{b}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-xs text-slate-400">{form.allowedBranches.length ? `${form.allowedBranches.length} selected` : "Pick the branches that take this course."}</p>
        </div>
      </form>
    </Modal>
  );
}
