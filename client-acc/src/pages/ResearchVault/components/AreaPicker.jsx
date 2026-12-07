import { Check, Plus } from "lucide-react";
import { LABEL, TAG } from "./ui";

// Multi-select research areas as toggle chips. With onCustomChange an "Other" chip lets the
// student type a new area, which admins review before it becomes a filter.
export default function AreaPicker({ areas, selected, onChange, custom, onCustomChange }) {
  const toggle = (id) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const customOn = custom !== undefined && custom !== null && custom !== "";
  const chipClass = (on) =>
    `${TAG} cursor-pointer border px-2.5 py-1 transition-colors ${on ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"}`;

  return (
    <div>
      <p className={LABEL}>Research areas</p>
      <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-md border border-slate-200 p-2">
        {areas.map((a) => {
          const on = selected.includes(a.id);
          return (
            <button key={a.id} type="button" aria-pressed={on} onClick={() => toggle(a.id)} className={chipClass(on)}>
              {on && <Check size={11} aria-hidden="true" />} {a.name}
            </button>
          );
        })}
        {onCustomChange && (
          <button type="button" aria-pressed={customOn} onClick={() => onCustomChange(customOn ? "" : " ")} className={`${chipClass(customOn)} ${customOn ? "" : "border-dashed"}`}>
            {customOn ? <Check size={11} aria-hidden="true" /> : <Plus size={11} aria-hidden="true" />} Other
          </button>
        )}
        {areas.length === 0 && <span className="px-1 text-xs text-slate-400">Loading areas…</span>}
      </div>
      {onCustomChange && customOn && (
        <>
          <input
            type="text"
            maxLength={60}
            value={custom.trimStart()}
            onChange={(e) => onCustomChange(e.target.value || " ")}
            placeholder="Your research area, e.g. Quantum materials"
            aria-label="Other research area"
            className="mt-2 w-full rounded-md border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]"
          />
          <p className="mt-1 text-xs text-slate-400">New areas are reviewed by admins before they appear as filters.</p>
        </>
      )}
    </div>
  );
}
