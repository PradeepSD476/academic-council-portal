import { useEffect, useRef } from "react";
import { Bold, Italic, Link as LinkIcon, List, ListOrdered, Strikethrough } from "lucide-react";

const TOOLS = [
  { command: "bold", label: "Bold", icon: Bold },
  { command: "italic", label: "Italic", icon: Italic },
  { command: "strikeThrough", label: "Strikethrough", icon: Strikethrough },
  { command: "createLink", label: "Link", icon: LinkIcon },
  { command: "insertUnorderedList", label: "Bullet list", icon: List },
  { command: "insertOrderedList", label: "Numbered list", icon: ListOrdered },
];

// A small contentEditable editor that emits HTML. `footer` renders inside the box, under the
// text, next to the formatting buttons (e.g. a submit button).
export default function RichTextEditor({ value, onChange, placeholder = "Write something…", minHeight = "6rem", autoFocus = false, footer = null, label }) {
  const editorRef = useRef(null);

  // Only write external values in (e.g. clearing after submit); typing already matches.
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) editorRef.current.innerHTML = value || "";
  }, [value]);

  useEffect(() => {
    if (autoFocus) editorRef.current?.focus();
  }, [autoFocus]);

  const emit = () => onChange(editorRef.current?.innerHTML ?? "");

  const apply = (event, command) => {
    event.preventDefault(); // keep the text selection
    if (command === "createLink") {
      const url = window.prompt("Link URL");
      if (!url) return;
      document.execCommand(command, false, url);
    } else {
      document.execCommand(command, false, null);
    }
    emit();
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white transition-colors focus-within:border-[var(--color-secondary)] focus-within:ring-1 focus-within:ring-[var(--color-secondary)]">
      <div
        ref={editorRef}
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label={label || placeholder}
        onInput={emit}
        onBlur={emit}
        data-placeholder={placeholder}
        style={{ minHeight }}
        className="format-prose max-h-[50vh] overflow-y-auto px-3.5 py-3 text-sm leading-relaxed text-slate-900 outline-none empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)]"
      />
      <div className="flex items-center gap-0.5 px-2 pb-2">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.command}
              type="button"
              onMouseDown={(event) => apply(event, tool.command)}
              title={tool.label}
              aria-label={tool.label}
              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <Icon size={14} strokeWidth={2.25} aria-hidden="true" />
            </button>
          );
        })}
        {footer && <div className="ml-auto">{footer}</div>}
      </div>
    </div>
  );
}

