import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

// A collapsible group of sidebar rows. The open/closed state is remembered per section in this
// browser; if storage is unavailable the section simply starts open.
const storageKey = (id) => `sidebar.collapsed.${id}`;

function readCollapsed(id) {
  try {
    return localStorage.getItem(storageKey(id)) === "1";
  } catch {
    return false;
  }
}

function writeCollapsed(id, collapsed) {
  try {
    if (collapsed) localStorage.setItem(storageKey(id), "1");
    else localStorage.removeItem(storageKey(id));
  } catch {
    // Not remembered; harmless.
  }
}

export default function SidebarSection({ id, title, children }) {
  const [collapsed, setCollapsed] = useState(() => readCollapsed(id));
  const listId = useId();

  const toggle = () => {
    setCollapsed((value) => {
      writeCollapsed(id, !value);
      return !value;
    });
  };

  return (
    <section className="mt-4 first:mt-2">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={!collapsed}
        aria-controls={listId}
        className="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
      >
        {title}
        <ChevronDown size={12} className={`transition-transform ${collapsed ? "-rotate-90" : ""}`} aria-hidden="true" />
      </button>
      <div id={listId} hidden={collapsed} className="mt-0.5 space-y-0.5">
        {children}
      </div>
    </section>
  );
}
