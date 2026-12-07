import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { CalendarClock, CircleCheck, CircleOff, ExternalLink, Landmark, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Modal, PageHeader, Skeleton, cardClass, dangerButton, inputClass, outlineButton, primaryButton } from "../../admin/careers/components/ui";
import { CATEGORIES, category, deadlineText, detailPath } from "../financeVault";

const API = `${import.meta.env.VITE_API_URL}/v1/finance-vault`;
const STATUS_TABS = [
  { key: "ALL", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "INACTIVE", label: "Inactive" },
];

// Whole days from today to the deadline (negative once passed), or null with no deadline.
function daysLeft(date) {
  if (!date) return null;
  const start = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((start(new Date(date)) - start(new Date())) / 86400000);
}

// Finance Vault admin: counts, a filterable list of every opportunity, and edit/delete.
export default function FinanceDashboard() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("ALL");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let alive = true;
    axios.get(API, { params: { page: 1, limit: 100 }, withCredentials: true })
      .then(({ data }) => { if (alive) setItems(data.data || []); })
      .catch(() => toast.error("Couldn't load finance opportunities."))
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const counts = useMemo(() => {
    const active = items.filter((o) => o.isActive).length;
    const closingSoon = items.filter((o) => {
      const d = daysLeft(o.deadline);
      return o.isActive && d !== null && d >= 0 && d <= 14;
    }).length;
    return { total: items.length, active, inactive: items.length - active, closingSoon };
  }, [items]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((o) =>
      (tab === "ALL" || (tab === "ACTIVE" ? o.isActive : !o.isActive)) &&
      (!type || o.category === type) &&
      (!term || o.title?.toLowerCase().includes(term) || o.provider?.toLowerCase().includes(term)),
    );
  }, [items, tab, type, q]);

  const remove = async () => {
    const target = deleting;
    setDeleting(null);
    setBusyId(target.id);
    try {
      await axios.delete(`${API}/${target.id}`, { withCredentials: true });
      setItems((list) => list.filter((o) => o.id !== target.id));
      toast.success("Opportunity deleted.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Couldn't delete the opportunity.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={Landmark} title="Finance Vault" subtitle="Scholarships, fee waivers, education loans and other financial support shown to students.">
        <Link to="/admin/finance-vault/add" className={primaryButton}><Plus size={14} aria-hidden="true" /> Add opportunity</Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Landmark} label="Total" value={counts.total} loading={loading} />
        <Stat icon={CircleCheck} label="Active" value={counts.active} loading={loading} tone="text-emerald-700" />
        <Stat icon={CircleOff} label="Inactive" value={counts.inactive} loading={loading} tone="text-slate-500" />
        <Stat icon={CalendarClock} label="Closing in 14 days" value={counts.closingSoon} loading={loading} tone="text-amber-700" />
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Status">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${tab === t.key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row md:ml-auto">
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Category" className={`${inputClass} cursor-pointer sm:w-48`}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <div className="relative sm:w-72">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title or provider" aria-label="Search opportunities" className={`${inputClass} pl-9`} />
          </div>
        </div>
      </div>

      {loading ? (
        <Skeleton rows={6} />
      ) : shown.length === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <Landmark size={28} className="mx-auto text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-700">{items.length ? "Nothing matches these filters." : "No opportunities yet."}</p>
          <p className="mt-1 text-xs text-slate-500">{items.length ? "Try another status or category." : "Add the first scholarship or waiver for students to find."}</p>
          {!items.length && <Link to="/admin/finance-vault/add" className={`${primaryButton} mt-4`}><Plus size={14} aria-hidden="true" /> Add opportunity</Link>}
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className="hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_7rem_6.5rem] gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 md:grid">
            <span>Opportunity</span><span>Category</span><span>Deadline</span><span>Status</span><span className="text-right">Actions</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {shown.map((o) => (
              <Row key={o.id} item={o} busy={busyId === o.id} onDelete={() => setDeleting(o)} />
            ))}
          </ul>
          <p className="border-t border-slate-100 px-5 py-2.5 text-xs text-slate-500">Showing {shown.length} of {items.length}</p>
        </div>
      )}

      {deleting && (
        <Modal
          title="Delete this opportunity?"
          onClose={() => setDeleting(null)}
          footer={<>
            <button type="button" onClick={() => setDeleting(null)} className={outlineButton}>Cancel</button>
            <button type="button" onClick={remove} className={dangerButton}><Trash2 size={14} aria-hidden="true" /> Delete</button>
          </>}
        >
          <p className="text-sm text-slate-600">
            "<span className="font-semibold text-slate-900">{deleting.title}</span>" will be removed from the Finance Vault for everyone. This can't be undone. To hide it for now, edit it and mark it inactive instead.
          </p>
        </Modal>
      )}
    </div>
  );
}

function Stat({ icon, label, value, loading, tone = "text-[var(--color-primary)]" }) {
  const Icon = icon;
  return (
    <div className={`${cardClass} p-4`}>
      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500"><Icon size={13} aria-hidden="true" /> {label}</p>
      {loading ? <div className="mt-1.5 h-7 w-12 animate-pulse rounded bg-slate-100" /> : <p className={`mt-1 text-2xl font-semibold ${tone}`}>{value}</p>}
    </div>
  );
}

// One opportunity: title and provider, category, deadline (with days left or "passed"),
// status, then view / edit / delete.
function Row({ item, busy, onDelete }) {
  const cat = category(item.category);
  const days = daysLeft(item.deadline);
  const action = "flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[var(--color-primary)] transition cursor-pointer";

  return (
    <li className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-3.5 hover:bg-slate-50/70 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_7rem_6.5rem] ${busy ? "opacity-50" : ""}`}>
      <div className="min-w-0">
        <Link to={`/admin/finance-vault/edit/${item.id}`} className="block truncate text-sm font-semibold text-[var(--color-primary)] hover:text-[var(--color-secondary)]">{item.title}</Link>
        <p className="truncate text-xs text-slate-500">{item.provider || "No provider listed"}{item.amount ? ` · ${item.amount}` : ""}</p>
      </div>

      <div className="order-last col-span-2 flex flex-wrap items-center gap-2 md:order-none md:col-span-1">
        <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${cat.tone}`}>{cat.label}</span>
        <span className="text-xs text-slate-500 md:hidden">
          {item.deadline ? deadlineText(item.deadline) : "No deadline"} · {item.isActive ? "Active" : "Inactive"}
        </span>
      </div>

      <div className="hidden text-xs md:block">
        {item.deadline ? (
          <>
            <p className="font-medium text-slate-700">{deadlineText(item.deadline)}</p>
            <p className={days < 0 ? "text-slate-400" : days <= 14 ? "text-amber-700" : "text-slate-500"}>
              {days < 0 ? "Passed" : days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"} left`}
            </p>
          </>
        ) : (
          <p className="text-slate-400">Rolling</p>
        )}
      </div>

      <div className="hidden md:block">
        <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${item.isActive ? "border-emerald-100 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-100 text-slate-600"}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${item.isActive ? "bg-emerald-500" : "bg-slate-400"}`} aria-hidden="true" />
          {item.isActive ? "Active" : "Inactive"}
        </span>
      </div>

      <div className="flex items-center justify-end gap-0.5">
        <a href={detailPath(item.id)} target="_blank" rel="noreferrer" title="View as a student" aria-label={`View ${item.title} as a student`} className={action}><ExternalLink size={15} aria-hidden="true" /></a>
        <Link to={`/admin/finance-vault/edit/${item.id}`} title="Edit" aria-label={`Edit ${item.title}`} className={action}><Pencil size={15} aria-hidden="true" /></Link>
        <button type="button" onClick={onDelete} disabled={busy} title="Delete" aria-label={`Delete ${item.title}`} className={`${action} hover:bg-rose-50 hover:text-rose-600`}><Trash2 size={15} aria-hidden="true" /></button>
      </div>
    </li>
  );
}
