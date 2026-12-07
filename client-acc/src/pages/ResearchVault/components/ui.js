// Class names shared by the Research Vault pages, matching the rest of the redesign.

export const INPUT =
  "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]";
export const SELECT =
  "rounded-md border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-700 outline-none cursor-pointer focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]";
export const LABEL = "mb-1 block text-[13px] font-medium text-slate-700";
export const HINT = "font-normal text-slate-400";

export const PRIMARY =
  "inline-flex items-center justify-center gap-1.5 rounded-md bg-[var(--color-secondary)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";
export const SECONDARY =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";
export const SMALL_BUTTON =
  "relative z-10 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer";
export const ICON_BUTTON =
  "relative z-10 flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer";

export const TAG = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium";
export const SECTION_TITLE = "text-[15px] font-semibold text-slate-900";
export const CARD = "rounded-xl border border-slate-200 bg-white";

export const chip = (active) =>
  `inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
    active ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
  }`;
export const DANGER =
  "inline-flex items-center justify-center gap-1.5 rounded-md bg-rose-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-rose-700 cursor-pointer disabled:opacity-50";
