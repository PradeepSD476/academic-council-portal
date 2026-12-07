import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { ExternalLink, FolderOpen, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { getFilePath } from "../../lib/getFilePath.js";
import { FILE_KIND_STYLES, fileKind, fileName } from "../../lib/fileKind";
import { getResourceShortLabel } from "../student/resourceTypes";
import { Modal, PageHeader, Pager, Skeleton, cardClass, dangerButton, headClass, iconButton, inputClass, labelClass, outlineButton, primaryButton } from "./careers/components/ui";

const API = `${import.meta.env.VITE_API_URL}/v1/resources`;
const LIMIT = 10;
const EMPTY = { title: "", description: "", filePath: "", resourceType: "LECTURE_SLIDE", courseId: "" };

// Every type the upload form offers, in the order shown.
const TYPES = [
  ["LECTURE_SLIDE", "Lecture slides"], ["NOTES", "Notes"], ["PYQ", "Previous year questions"], ["TUTORIAL", "Tutorial sheets"],
  ["ASSIGNMENT", "Assignments"], ["BOOK", "Reference books"], ["LAB_MANUAL", "Lab manual"], ["LAB_ASSIGNMENT", "Lab assignments"],
  ["PROJECT", "Project guidelines"], ["SYLLABUS", "Syllabus"], ["QUESTION_BANK", "Question bank"], ["REFERENCE_MATERIAL", "Reference material"],
  ["PRESENTATION", "Presentations"], ["VIDEO_LECTURE", "Video lectures"], ["SOFTWARE", "Software / tools"], ["DATASET", "Datasets"],
  ["READING_MATERIAL", "Reading material"], ["CASE_STUDY", "Case studies"], ["EXAM_NOTICE", "Exam notices"], ["TIME_TABLE", "Time table"], ["OTHER", "Other"],
];

// Course files: a paged list of every upload, with add (several files at once), edit and delete.
export default function ManageResources() {
  const [resources, setResources] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API}/all`, { params: { page, limit: LIMIT }, withCredentials: true });
      setResources(data?.data ?? []);
      setHasMore((data?.data ?? []).length === LIMIT);
    } catch {
      toast.error("Couldn't load course files.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    axios.get(`${import.meta.env.VITE_API_URL}/v1/courses`, { params: { limit: 500 }, withCredentials: true })
      .then(({ data }) => setCourses(data?.data?.courses || data?.data || []))
      .catch(() => {});
  }, []);

  const remove = async () => {
    const target = deleting;
    setDeleting(null);
    try {
      await axios.delete(`${API}/${target.id}`, { withCredentials: true });
      toast.success("File deleted.");
      load();
    } catch {
      toast.error("Couldn't delete the file.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Course files" subtitle="Upload slides, notes, question papers and other material for each course.">
        <button type="button" onClick={() => setEditing({})} className={primaryButton}><Plus size={15} aria-hidden="true" /> Upload files</button>
      </PageHeader>

      {loading && resources.length === 0 ? (
        <Skeleton rows={6} />
      ) : resources.length === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <FolderOpen size={28} className="mx-auto text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-700">No course files yet.</p>
          <p className="mt-1 text-xs text-slate-500">Upload the first file for students.</p>
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className={`hidden grid-cols-[minmax(0,2.5fr)_8rem_7rem_5.5rem] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5 md:grid ${headClass}`}>
            <span>File</span><span>Type</span><span>Course</span><span className="text-right">Actions</span>
          </div>
          <ul className={`divide-y divide-slate-100 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {resources.map((res) => {
              const kind = fileKind(res.filePath);
              const course = res.course?.courseCode || res.courseCode || "General";
              return (
                <li key={res.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3 md:grid-cols-[minmax(0,2.5fr)_8rem_7rem_5.5rem]">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`flex h-9 w-11 shrink-0 items-center justify-center rounded-md border text-[10px] font-semibold ${FILE_KIND_STYLES[kind]}`}>{kind}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{res.title}</p>
                      <p className="truncate text-xs text-slate-500">{res.description || fileName(res.filePath)}</p>
                    </div>
                  </div>
                  <p className="order-last col-span-2 truncate text-xs text-slate-500 md:order-none md:col-span-1 md:text-[13px] md:text-slate-600">
                    {getResourceShortLabel(res.resourceType)}<span className="md:hidden"> · {course}</span>
                  </p>
                  <p className="hidden font-mono text-xs uppercase text-slate-600 md:block">{course}</p>
                  <div className="flex justify-end gap-0.5">
                    {res.fileURL && (
                      <a href={res.fileURL} target="_blank" rel="noopener noreferrer" aria-label={`Open ${res.title}`} title="Open file" className={iconButton}><ExternalLink size={15} aria-hidden="true" /></a>
                    )}
                    <button type="button" onClick={() => setEditing(res)} aria-label={`Edit ${res.title}`} title="Edit" className={iconButton}><Pencil size={15} aria-hidden="true" /></button>
                    <button type="button" onClick={() => setDeleting(res)} aria-label={`Delete ${res.title}`} title="Delete" className={`${iconButton} hover:bg-rose-50 hover:text-rose-600`}><Trash2 size={15} aria-hidden="true" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pager page={page} setPage={setPage} hasMore={hasMore} loading={loading} />
        </div>
      )}

      {editing && <ResourceDialog resource={editing} courses={courses} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}

      {deleting && (
        <Modal
          title="Delete this file?"
          onClose={() => setDeleting(null)}
          footer={<>
            <button type="button" onClick={() => setDeleting(null)} className={outlineButton}>Cancel</button>
            <button type="button" onClick={remove} className={dangerButton}><Trash2 size={14} aria-hidden="true" /> Delete</button>
          </>}
        >
          <p className="text-sm text-slate-600">"<span className="font-medium text-slate-900">{deleting.title}</span>" will be removed from the course for everyone. This can't be undone.</p>
        </Modal>
      )}
    </div>
  );
}

// Add (one or many files) or edit one resource. With several files, each file's name becomes its title.
function ResourceDialog({ resource, courses, onClose, onSaved }) {
  const editing = Boolean(resource.id);
  const [form, setForm] = useState(editing ? {
    title: resource.title,
    description: resource.description || "",
    filePath: resource.filePath,
    resourceType: resource.resourceType,
    courseId: resource.courseId || resource.course?.id || "",
  } : EMPTY);
  const [files, setFiles] = useState([]);
  const [notify, setNotify] = useState(true);
  const [saving, setSaving] = useState(false);
  const many = !editing && files.length > 1;
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  const upload = async (file) => {
    const result = await getFilePath({ file, folder: "resources" });
    return result?.filePath || null;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!editing && files.length === 0 && !form.filePath) {
      toast.error("Choose a file to upload.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        let filePath = form.filePath;
        if (files.length) {
          filePath = await upload(files[0]);
          if (!filePath) throw new Error("upload failed");
        }
        await axios.patch(`${API}/${resource.id}`, { ...form, filePath, courseId: parseInt(form.courseId, 10) }, { withCredentials: true });
        toast.success("File updated.");
      } else {
        const courseCode = courses.find((c) => c.id === parseInt(form.courseId, 10))?.courseCode || "";
        const { courseId: _courseId, ...rest } = form;
        let added = 0;
        for (const file of files.length ? files : [null]) {
          let filePath = form.filePath;
          if (file) {
            filePath = await upload(file);
            if (!filePath) { toast.error(`Couldn't upload ${file.name}.`); continue; }
          }
          const fromName = file ? file.name.replace(/\.[^/.]+$/, "") : "Resource";
          const title = many || !form.title ? fromName : form.title;
          await axios.post(API, { ...rest, title, filePath, courseCode, notifyUsers: notify }, { withCredentials: true });
          added += 1;
        }
        if (added) toast.success(added === 1 ? "File uploaded." : `${added} files uploaded.`);
      }
      onSaved();
    } catch {
      toast.error("Couldn't save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editing ? "Edit file" : "Upload files"}
      onClose={saving ? () => {} : onClose}
      footer={<>
        <button type="button" onClick={onClose} disabled={saving} className={outlineButton}>Cancel</button>
        <button type="submit" form="resource-form" disabled={saving} className={primaryButton}>
          {saving && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
          {saving ? "Uploading…" : editing ? "Save changes" : files.length > 1 ? `Upload ${files.length} files` : "Upload"}
        </button>
      </>}
    >
      <form id="resource-form" onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="r-file" className={labelClass}>{editing ? "Replace file" : "Files"} {editing && <span className="font-normal text-slate-400">(optional)</span>}</label>
          <input
            id="r-file"
            type="file"
            multiple={!editing}
            onChange={(e) => setFiles(Array.from(e.target.files))}
            className="w-full text-xs text-slate-500 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-slate-200 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-50"
          />
          {files.length > 1 && (
            <ul className="mt-2 max-h-24 space-y-0.5 overflow-y-auto text-xs text-slate-500">
              {files.map((f, i) => <li key={i} className="truncate">{f.name}</li>)}
            </ul>
          )}
          {editing && !files.length && form.filePath && <p className="mt-1 truncate text-xs text-slate-400">Current file: {fileName(form.filePath)}</p>}
        </div>
        <div>
          <label htmlFor="r-title" className={labelClass}>Title</label>
          <input
            id="r-title"
            required={!many}
            disabled={many}
            value={many ? "" : form.title}
            onChange={set("title")}
            placeholder={many ? "Each file's name is used as its title" : "e.g. End-sem 2024 paper with solutions"}
            className={`${inputClass} disabled:bg-slate-50`}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="r-course" className={labelClass}>Course</label>
            <select id="r-course" required value={form.courseId} onChange={set("courseId")} className={`${inputClass} cursor-pointer`}>
              <option value="">Choose a course</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.courseCode} · {c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="r-type" className={labelClass}>Type</label>
            <select id="r-type" value={form.resourceType} onChange={set("resourceType")} className={`${inputClass} cursor-pointer`}>
              {TYPES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="r-desc" className={labelClass}>Description <span className="font-normal text-slate-400">(optional)</span></label>
          <textarea id="r-desc" rows={3} value={form.description} onChange={set("description")} placeholder="Semester, instructor, anything useful" className={`${inputClass} resize-y`} />
        </div>
        {!editing && (
          <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-slate-700">
            <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-4 w-4 cursor-pointer rounded accent-[var(--color-secondary)]" />
            Notify students in this course
          </label>
        )}
      </form>
    </Modal>
  );
}
