import { Loader2 } from "lucide-react";

// Building blocks shared by the settings pages: a centred page with a title, titled sections,
// bordered cards, and label/control rows inside them.

export function SettingsPage({ title, children }) {
  return (
    <div className="mx-auto w-full max-w-2xl py-4 sm:py-8">
      <h1 className="mb-8 text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
      <div className="space-y-10">{children}</div>
    </div>
  );
}

export function SettingsSection({ title, description, children }) {
  return (
    <section>
      {(title || description) && (
        <header className="mb-3 px-1">
          {title && <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>}
          {description && <p className="mt-1 text-[13px] text-slate-500">{description}</p>}
        </header>
      )}
      {children}
    </section>
  );
}

export function SettingsCard({ children, className = "" }) {
  return (
    <div className={`divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-4 shadow-xs ${className}`}>
      {children}
    </div>
  );
}

// One row: label (and optional description) on the left, the control or value on the right.
export function SettingsRow({ label, description, htmlFor, labelId, descriptionId, children }) {
  const Label = htmlFor ? "label" : "p";
  return (
    <div className="flex min-h-14 flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <Label id={labelId} htmlFor={htmlFor} className="block text-[13px] font-medium text-slate-900">{label}</Label>
        {description && <p id={descriptionId} className="mt-0.5 text-xs text-slate-500">{description}</p>}
      </div>
      <div className="min-w-0 shrink-0 sm:max-w-[60%] sm:text-right">{children}</div>
    </div>
  );
}

export function Toggle({ checked, onChange, disabled, busy, labelledBy, describedBy }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60 ${
        checked ? "bg-blue-600" : "bg-slate-300"
      }`}
    >
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-full bg-white shadow-sm transition-transform ${
          checked ? "translate-x-4.5" : "translate-x-0.5"
        }`}
      >
        {busy && <Loader2 size={10} className="animate-spin text-blue-600" />}
      </span>
    </button>
  );
}

export function LoadError({ message, onRetry }) {
  return (
    <div role="alert" className="rounded-xl border border-rose-200 bg-white p-4 text-[13px] text-rose-700">
      {message}
      <button type="button" onClick={onRetry} className="ml-3 font-semibold underline cursor-pointer">Retry</button>
    </div>
  );
}

export function Loading({ label }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-8 text-[13px] text-slate-500">
      <Loader2 size={16} className="animate-spin text-blue-600" />
      {label}
    </div>
  );
}
