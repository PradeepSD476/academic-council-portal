import { useContext, useState } from "react";
import { FileText, FolderOpen, SearchX } from "lucide-react";
import toast from "react-hot-toast";
import AuthContext from "../../../context/auth/authContext";
import { researchVaultApi } from "../../../api/researchVaultApi";
import EmptyState from "../../Careers/components/EmptyState";
import { ConfirmDialog } from "../components/Dialog";
import { ListSkeleton, Pager, SearchBox, StatusTag } from "../components/common";
import { SELECT, TAG, chip } from "../components/ui";
import { RESOURCE_CATEGORIES, RESOURCE_FORMATS, RESOURCE_SORTS, errorMessage, listOf, resourceCategoryLabel, shortDate } from "../researchVault";
import { useVaultList } from "../useVaultList";
import ResourceDialog from "./ResourceDialog";
import ResourceFormDialog from "./ResourceFormDialog";
import ResourceRow from "./ResourceRow";

const PAGE_SIZE = 12;

// Guides and templates shared by students (SOPs, LORs, cold emails…), with category chips,
// format and sort controls, and "My submissions" for the student's own uploads.
export default function ResourcesSection({ vault, formOpen, setFormOpen }) {
  const { user } = useContext(AuthContext);
  const { areas, follows } = vault;
  const [search, setSearch] = useState("");
  const [areaId, setAreaId] = useState("");
  const [category, setCategory] = useState("");
  const [format, setFormat] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [showMine, setShowMine] = useState(false);
  const [mine, setMine] = useState(null);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null); // { mode, resource }
  const [withdrawing, setWithdrawing] = useState(null);
  const areaName = areas.find((a) => String(a.id) === areaId)?.name;

  const list = useVaultList(
    () => researchVaultApi.getResources({
      search,
      ...(areaName ? { area: areaName } : {}),
      ...(category ? { category } : {}),
      ...(format ? { format } : {}),
      sort,
      page,
      limit: PAGE_SIZE,
    }),
    [search, areaName, category, format, sort, page],
  );
  const total = list.response?.data?.pagination?.total ?? list.response?.data?.total ?? 0;

  const loadMine = () => {
    if (!user) return;
    researchVaultApi.getMyResources().then((res) => setMine(listOf(res))).catch(() => setMine([]));
  };
  const toggleMine = () => {
    if (!showMine && mine === null) loadMine();
    setShowMine(!showMine);
  };

  // Any filter change starts again from page 1.
  const filterBy = (setter) => (value) => { setter(value); setPage(1); };

  const withdraw = async () => {
    const target = withdrawing;
    setWithdrawing(null);
    try {
      await researchVaultApi.deleteMyResource(target.id);
      toast.success("Submission withdrawn.");
      loadMine();
    } catch (error) {
      toast.error(errorMessage(error, "Could not withdraw the submission."));
    }
  };

  const openSelected = (resource) => {
    setSelected(resource);
    researchVaultApi.recordResourceView(resource.id).catch(() => {});
  };

  let body;
  if (showMine) {
    body = mine === null ? <ListSkeleton rows={2} className="h-20" /> : mine.length === 0 ? (
      <EmptyState icon={FolderOpen} title="You haven't submitted any resources yet." detail="Your submissions and their review status will show here." action="Submit a resource" onAction={() => setFormOpen(true)} />
    ) : (
      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {mine.map((r) => (
          <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusTag status={r.status} />
                <span className={`${TAG} bg-slate-100 text-slate-600`}>{resourceCategoryLabel(r.resourceType)}</span>
              </div>
              <p className="mt-1 text-[14px] font-semibold text-slate-900">{r.title}</p>
              {r.status === "REJECTED" && (r.rejectionReason || r.rejection_reason) && <p className="mt-1 text-xs text-rose-700">Reviewer's note: {r.rejectionReason || r.rejection_reason}</p>}
              <p className="mt-1 text-xs text-slate-500">{shortDate(r.createdAt)}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-xs font-medium">
              {r.status === "PENDING" && (
                <>
                  <button type="button" onClick={() => setEditing({ mode: "edit", resource: r })} className="text-[var(--color-secondary)] hover:underline cursor-pointer">Edit</button>
                  <button type="button" onClick={() => setWithdrawing(r)} className="text-rose-600 hover:underline cursor-pointer">Withdraw</button>
                </>
              )}
              {r.status === "REJECTED" && (
                <button type="button" onClick={() => setEditing({ mode: "submit", resource: r })} className="text-[var(--color-secondary)] hover:underline cursor-pointer">Resubmit as new</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    );
  } else if (list.loading && list.items.length === 0) {
    body = <ListSkeleton rows={4} className="h-24" />;
  } else if (list.error) {
    body = <EmptyState icon={SearchX} title="Resources could not be loaded." detail={list.error} action="Retry" onAction={list.reload} />;
  } else if (list.items.length === 0) {
    body = <EmptyState icon={FolderOpen} title="No resources match these filters." detail="Try another category, or share one that helped you." action="Submit a resource" onAction={() => setFormOpen(true)} />;
  } else {
    body = (
      <>
        <ul className={`divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white transition-opacity ${list.loading ? "opacity-60" : ""}`}>
          {list.items.map((r) => <ResourceRow key={r.id} resource={r} areas={areas} follows={follows} onSelect={openSelected} />)}
        </ul>
        <Pager page={page} totalPages={Math.ceil(total / PAGE_SIZE)} onChange={setPage} />
      </>
    );
  }

  return (
    <div className="space-y-4">
      {!showMine && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchBox value={search} onChange={filterBy(setSearch)} placeholder="Search resources" className="flex-1" />
          <select value={areaId} onChange={(e) => filterBy(setAreaId)(e.target.value)} aria-label="Research area" className={`${SELECT} sm:w-44`}>
            <option value="">All research areas</option>
            {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select value={format} onChange={(e) => filterBy(setFormat)(e.target.value)} aria-label="Format" className={`${SELECT} sm:w-36`}>
            {RESOURCE_FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
          <select value={sort} onChange={(e) => filterBy(setSort)(e.target.value)} aria-label="Sort" className={`${SELECT} sm:w-40`}>
            {RESOURCE_SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      )}

      <div className="flex items-center gap-3">
        <div className="-mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 pb-1 scrollbar-none" role="group" aria-label="Category">
          {[{ value: "", label: "All" }, ...RESOURCE_CATEGORIES].map((c) => (
            <button key={c.value} type="button" aria-pressed={!showMine && category === c.value} onClick={() => { filterBy(setCategory)(c.value); setShowMine(false); }} className={chip(!showMine && category === c.value)}>
              {c.label}
            </button>
          ))}
        </div>
        {user && (
          <button type="button" aria-pressed={showMine} onClick={toggleMine} className={`${chip(showMine)} mb-1`}>
            <FileText size={13} aria-hidden="true" /> My submissions
          </button>
        )}
      </div>
      {!showMine && !list.loading && total > 0 && <p className="text-[13px] text-slate-500">{total} resource{total === 1 ? "" : "s"}</p>}

      {body}

      {selected && <ResourceDialog resource={selected} areas={areas} follows={follows} onClose={() => setSelected(null)} />}
      {(formOpen || editing) && (
        <ResourceFormDialog
          mode={editing?.mode ?? "submit"}
          resource={editing?.resource}
          areas={areas}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          onDone={() => {
            loadMine();
            list.reload();
            if (editing?.mode === "edit") setEditing(null);
          }}
        />
      )}
      {withdrawing && (
        <ConfirmDialog title="Withdraw this submission?" confirmLabel="Withdraw" cancelLabel="Keep it" onConfirm={withdraw} onClose={() => setWithdrawing(null)}>
          "{withdrawing.title}" will be deleted. This can't be undone.
        </ConfirmDialog>
      )}
    </div>
  );
}
