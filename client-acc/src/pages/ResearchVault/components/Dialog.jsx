import { useEffect } from "react";
import { X } from "lucide-react";
import { DANGER, SECONDARY } from "./ui";

// A centred dialog with a title row and a close button. Escape or a click outside closes it.
export function Dialog({ title, subtitle, onClose, children, wide = false, labelId = "vault-dialog-title" }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl ${wide ? "max-w-2xl" : "max-w-lg"}`}
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4">
          <div className="min-w-0">
            <h2 id={labelId} className="text-[15px] font-semibold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-slate-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer">
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className="p-5">{children}</div>
      </section>
    </div>
  );
}

// "Are you sure?" for actions that can't be undone or that remove something.
export function ConfirmDialog({ title, children, confirmLabel, cancelLabel = "Cancel", onConfirm, onClose }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="vault-confirm-title" className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
        <h2 id="vault-confirm-title" className="text-[15px] font-semibold text-slate-900">{title}</h2>
        <div className="mt-2 text-[13px] leading-relaxed text-slate-600">{children}</div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={SECONDARY}>{cancelLabel}</button>
          <button type="button" onClick={onConfirm} className={DANGER}>{confirmLabel}</button>
        </div>
      </section>
    </div>
  );
}
