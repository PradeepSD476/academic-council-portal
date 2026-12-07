import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BookOpen, Clock, FilePlus, FolderPlus, Pencil, Plus, Trash2 } from "lucide-react";
import { roadmapApi } from "../../api/roadmapApi";
import RoadmapEditor from "../../components/RoadmapEditor";
import { Modal, PageHeader, Skeleton, cardClass, dangerButton, iconButton, inputClass, labelClass, outlineButton, primaryButton } from "./careers/components/ui";

const DANGER_ICON = `${iconButton} hover:bg-rose-50 hover:text-rose-600`;

// Level Up roadmaps: pick a roadmap on the left, then manage its sections and chapters on the right.
// Writing or editing a chapter swaps the page for the full-width chapter editor.
export default function ManageRoadmap() {
  const [roadmaps, setRoadmaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [dialog, setDialog] = useState(null); // "roadmap" | "section"
  const [confirm, setConfirm] = useState(null); // { kind, id, title }
  const [chapter, setChapter] = useState(null); // { sectionId, chapter? } while editing
  const [savingChapter, setSavingChapter] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await roadmapApi.getAllRoadmaps();
      if (res?.success) {
        setRoadmaps(res.data);
        setSelectedId((id) => (res.data.some((r) => r.id === id) ? id : res.data[0]?.id ?? null));
      }
    } catch {
      toast.error("Couldn't load roadmaps.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const selected = roadmaps.find((r) => r.id === selectedId) ?? null;

  const runConfirm = async () => {
    const { kind, id } = confirm;
    setConfirm(null);
    const actions = {
      roadmap: [roadmapApi.deleteRoadmap, "Roadmap deleted."],
      section: [roadmapApi.deleteSection, "Section deleted."],
      chapter: [roadmapApi.deleteChapter, "Chapter deleted."],
    };
    const [run, message] = actions[kind];
    try {
      await run(id);
      toast.success(message);
      load();
    } catch {
      toast.error(`Couldn't delete the ${kind}.`);
    }
  };

  const saveChapter = async ({ title, content, duration }) => {
    setSavingChapter(true);
    try {
      if (chapter.chapter?.id) await roadmapApi.updateChapter(chapter.chapter.id, { title, content, duration });
      else await roadmapApi.createChapter({ sectionId: chapter.sectionId, title, content, duration });
      toast.success(chapter.chapter?.id ? "Chapter saved." : "Chapter added.");
      setChapter(null);
      load();
    } catch {
      toast.error("Couldn't save the chapter.");
    } finally {
      setSavingChapter(false);
    }
  };

  if (chapter) {
    return (
      <RoadmapEditor
        initialTitle={chapter.chapter?.title || ""}
        initialContent={chapter.chapter?.content || ""}
        initialDuration={chapter.chapter?.duration || "10 mins"}
        onSave={saveChapter}
        onCancel={() => setChapter(null)}
        isSaving={savingChapter}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Level Up" subtitle="Build learning roadmaps out of sections and chapters.">
        <button type="button" onClick={() => setDialog("roadmap")} className={primaryButton}><Plus size={15} aria-hidden="true" /> New roadmap</button>
      </PageHeader>

      {loading ? (
        <Skeleton rows={5} />
      ) : roadmaps.length === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <BookOpen size={28} className="mx-auto text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-700">No roadmaps yet.</p>
          <p className="mt-1 text-xs text-slate-500">Create the first learning track for students.</p>
          <button type="button" onClick={() => setDialog("roadmap")} className={`${primaryButton} mt-4`}><Plus size={14} aria-hidden="true" /> New roadmap</button>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <nav aria-label="Roadmaps" className="space-y-1 lg:sticky lg:top-4">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Roadmaps · {roadmaps.length}</p>
            {roadmaps.map((r) => {
              const active = r.id === selectedId;
              const chapters = (r.sections ?? []).reduce((n, s) => n + (s.chapters?.length ?? 0), 0);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedId(r.id)}
                  aria-current={active ? "true" : undefined}
                  className={`block w-full rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer ${active ? "bg-white ring-1 ring-slate-200" : "hover:bg-white/70"}`}
                >
                  <span className={`block truncate text-sm ${active ? "font-semibold text-slate-900" : "font-medium text-slate-700"}`}>{r.title}</span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">
                    {r.domain || "CS"} · {r.sections?.length || 0} sections · {chapters} chapters
                  </span>
                </button>
              );
            })}
          </nav>

          {selected && (
            <section className={`${cardClass} overflow-hidden`}>
              <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{selected.domain || "CS"}</p>
                  <h2 className="mt-0.5 text-lg font-semibold text-slate-900">{selected.title}</h2>
                  {selected.description && <p className="mt-1 text-[13px] text-slate-500">{selected.description}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" onClick={() => setDialog("section")} className={outlineButton}><FolderPlus size={14} aria-hidden="true" /> Add section</button>
                  <button type="button" onClick={() => setConfirm({ kind: "roadmap", id: selected.id, title: selected.title })} aria-label="Delete roadmap" title="Delete roadmap" className={DANGER_ICON}>
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {!selected.sections?.length ? (
                <div className="p-10 text-center">
                  <p className="text-sm text-slate-500">This roadmap has no sections yet.</p>
                  <button type="button" onClick={() => setDialog("section")} className={`${primaryButton} mt-3`}><FolderPlus size={14} aria-hidden="true" /> Add the first section</button>
                </div>
              ) : (
                <ol className="divide-y divide-slate-100">
                  {selected.sections.map((sec, i) => (
                    <li key={sec.id}>
                      <div className="flex items-center justify-between gap-3 bg-slate-50 px-5 py-2.5">
                        <h3 className="min-w-0 truncate text-[13px] font-semibold text-slate-900">
                          <span className="mr-2 text-slate-400">{i + 1}.</span>{sec.title}
                        </h3>
                        <div className="flex shrink-0 items-center gap-1">
                          <button type="button" onClick={() => setChapter({ sectionId: sec.id })} className={`${outlineButton} px-2.5 py-1 text-xs`}>
                            <FilePlus size={13} aria-hidden="true" /> Chapter
                          </button>
                          <button type="button" onClick={() => setConfirm({ kind: "section", id: sec.id, title: sec.title })} aria-label={`Delete section ${sec.title}`} title="Delete section" className={DANGER_ICON}>
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      {!sec.chapters?.length ? (
                        <p className="px-5 py-3 text-xs text-slate-400">No chapters yet.</p>
                      ) : (
                        <ol className="divide-y divide-slate-100">
                          {sec.chapters.map((chap, j) => (
                            <li key={chap.id} className="flex items-center justify-between gap-3 px-5 py-2.5 hover:bg-slate-50/60">
                              <div className="flex min-w-0 items-center gap-3">
                                <span className="w-8 shrink-0 text-xs tabular-nums text-slate-400">{i + 1}.{j + 1}</span>
                                <span className="truncate text-[13px] text-slate-800">{chap.title}</span>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <span className="mr-2 hidden items-center gap-1 text-xs text-slate-400 sm:inline-flex"><Clock size={12} aria-hidden="true" />{chap.duration || "10 mins"}</span>
                                <button type="button" onClick={() => setChapter({ sectionId: sec.id, chapter: chap })} aria-label={`Edit ${chap.title}`} title="Edit" className={iconButton}><Pencil size={14} aria-hidden="true" /></button>
                                <button type="button" onClick={() => setConfirm({ kind: "chapter", id: chap.id, title: chap.title })} aria-label={`Delete ${chap.title}`} title="Delete" className={DANGER_ICON}><Trash2 size={14} aria-hidden="true" /></button>
                              </div>
                            </li>
                          ))}
                        </ol>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}
        </div>
      )}

      {dialog === "roadmap" && <RoadmapDialog onClose={() => setDialog(null)} onSaved={() => { setDialog(null); load(); }} />}
      {dialog === "section" && selected && (
        <SectionDialog roadmap={selected} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); load(); }} />
      )}

      {confirm && (
        <Modal
          title={`Delete this ${confirm.kind}?`}
          onClose={() => setConfirm(null)}
          footer={<>
            <button type="button" onClick={() => setConfirm(null)} className={outlineButton}>Cancel</button>
            <button type="button" onClick={runConfirm} className={dangerButton}><Trash2 size={14} aria-hidden="true" /> Delete</button>
          </>}
        >
          <p className="text-sm text-slate-600">
            "<span className="font-medium text-slate-900">{confirm.title}</span>"
            {confirm.kind === "roadmap" ? " and all its sections and chapters" : confirm.kind === "section" ? " and all its chapters" : ""} will be deleted. This can't be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}

function RoadmapDialog({ onClose, onSaved }) {
  const [form, setForm] = useState({ title: "", domain: "CS", description: "" });
  const [saving, setSaving] = useState(false);
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const res = await roadmapApi.createRoadmap(form);
      if (res?.success) {
        toast.success("Roadmap created.");
        onSaved();
      }
    } catch {
      toast.error("Couldn't create the roadmap.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="New roadmap"
      onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose} className={outlineButton}>Cancel</button>
        <button type="submit" form="roadmap-form" disabled={saving} className={primaryButton}>{saving ? "Creating…" : "Create"}</button>
      </>}
    >
      <form id="roadmap-form" onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="rm-title" className={labelClass}>Title</label>
          <input id="rm-title" required autoFocus value={form.title} onChange={set("title")} placeholder="e.g. Competitive programming" className={inputClass} />
        </div>
        <div>
          <label htmlFor="rm-domain" className={labelClass}>Track</label>
          <input id="rm-domain" value={form.domain} onChange={set("domain")} placeholder="e.g. CS, AI, Placements" className={inputClass} />
        </div>
        <div>
          <label htmlFor="rm-desc" className={labelClass}>Description <span className="font-normal text-slate-400">(optional)</span></label>
          <textarea id="rm-desc" rows={3} value={form.description} onChange={set("description")} placeholder="What students will learn" className={`${inputClass} resize-y`} />
        </div>
      </form>
    </Modal>
  );
}

function SectionDialog({ roadmap, onClose, onSaved }) {
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const res = await roadmapApi.createSection({ roadmapId: roadmap.id, title, order: (roadmap.sections?.length || 0) + 1 });
      if (res?.success) {
        toast.success("Section added.");
        onSaved();
      }
    } catch {
      toast.error("Couldn't add the section.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Add a section to ${roadmap.title}`}
      onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose} className={outlineButton}>Cancel</button>
        <button type="submit" form="section-form" disabled={saving} className={primaryButton}>{saving ? "Adding…" : "Add section"}</button>
      </>}
    >
      <form id="section-form" onSubmit={submit}>
        <label htmlFor="sec-title" className={labelClass}>Section title</label>
        <input id="sec-title" required autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Core fundamentals" className={inputClass} />
      </form>
    </Modal>
  );
}
