import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import toast from "react-hot-toast";
import { apiError, doubtApi } from "../../api/doubtApi";
import { MarkdownEditor } from "../../components/Markdown";
import { buildImageMap } from "../../lib/markdown";
import { DOUBT_CATEGORIES } from "./constants";

const TITLE_MIN = 8;
const TITLE_MAX = 150;

const INPUT = "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]";
const LABEL = "text-[13px] font-medium text-slate-700";

// Used for both "Ask a doubt" (/dashboard/doubts/ask) and editing one (/dashboard/doubts/:id/edit).
export default function AskDoubt() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [body, setBody] = useState("");
  const [images, setImages] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    (async () => {
      try {
        const res = await doubtApi.getDoubt(id);
        const doubt = res.data.data;
        if (!active) return;
        if (!doubt.canEdit) {
          toast.error("You can only edit your own doubt.");
          navigate(`/dashboard/doubts/${id}`, { replace: true });
          return;
        }
        setTitle(doubt.title);
        setCategory(doubt.category);
        setBody(doubt.rawBody);
        setImages(buildImageMap(doubt.rawBody, doubt.body));
        setLoading(false);
      } catch (err) {
        toast.error(apiError(err, "Could not load this doubt."));
        navigate("/dashboard/doubts", { replace: true });
      }
    })();
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (cleanTitle.length < TITLE_MIN) return toast.error(`Title must be at least ${TITLE_MIN} characters.`);
    if (!category) return toast.error("Please choose a category.");
    if (!body.trim()) return toast.error("Please describe your doubt.");

    setSaving(true);
    try {
      const payload = { title: cleanTitle, category, body: body.trim() };
      if (isEdit) {
        await doubtApi.updateDoubt(id, payload);
        toast.success("Doubt updated.");
        navigate(`/dashboard/doubts/${id}`);
      } else {
        const res = await doubtApi.createDoubt(payload);
        toast.success("Your doubt has been posted.");
        navigate(`/dashboard/doubts/${res.data.data.id}`);
      }
    } catch (err) {
      toast.error(apiError(err, "Could not save your doubt."));
    } finally {
      setSaving(false);
    }
  };

  const back = () => navigate(isEdit ? `/dashboard/doubts/${id}` : "/dashboard/doubts");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <button type="button" onClick={back} className="inline-flex items-center gap-1 text-[13px] text-slate-500 hover:text-slate-900 cursor-pointer">
          <ChevronLeft size={15} aria-hidden="true" /> {isEdit ? "Back to the doubt" : "Doubt Forum"}
        </button>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{isEdit ? "Edit your doubt" : "Ask a doubt"}</h1>
        <p className="mt-1 text-[13px] text-slate-500">A clear title and enough detail get you a faster answer.</p>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="doubt-title" className={LABEL}>
              Title <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id="doubt-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={TITLE_MAX}
              placeholder="e.g. How do I apply for a duplicate ID card?"
              className={INPUT}
            />
            <span className="self-end text-[11px] text-slate-400">
              {title.length}/{TITLE_MAX}
            </span>
          </div>

          <div className="flex flex-col gap-1.5 sm:max-w-xs">
            <label htmlFor="doubt-category" className={LABEL}>
              Category <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <select id="doubt-category" value={category} onChange={(e) => setCategory(e.target.value)} className={INPUT}>
              <option value="" disabled>
                Select category…
              </option>
              {DOUBT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="doubt-body" className={LABEL}>
              Details <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <MarkdownEditor
              id="doubt-body"
              value={body}
              onChange={setBody}
              rows={10}
              initialImages={images}
              allowFiles
              placeholder={"What exactly do you need to know? What have you already tried?\n\nMarkdown works: **bold**, lists, links, images and attached files."}
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-5">
            <button type="button" onClick={back} className="rounded-md border border-slate-200 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-[var(--color-secondary)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {saving ? "Saving…" : isEdit ? "Save changes" : "Post doubt"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
