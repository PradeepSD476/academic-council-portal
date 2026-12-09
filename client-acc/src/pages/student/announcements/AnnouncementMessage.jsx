import { ArrowUpRight, Pin } from "lucide-react";
import { FILE_KIND_STYLES, fileKind, fileName } from "../../../lib/fileKind";
import UserAvatar from "../../../components/profile/UserAvatar";
import UserLink from "../../../components/profile/UserLink";
import { isEdited, shownAt, timeLabel } from "./feed";

const URL_PATTERN = /(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;

// One announcement, laid out like a chat message: avatar, author and time, then the title,
// text (links clickable) and any attachment as a preview card.
export default function AnnouncementMessage({ announcement }) {
  const author = announcement.uploadedBy?.displayName || "Academic Office";
  const date = shownAt(announcement);
  const hasAttachment = Boolean(announcement.fileURL && announcement.filePath);
  const type = announcement.type && announcement.type !== "GENERAL" ? announcement.type.replace(/_/g, " ").toLowerCase() : null;

  return (
    <article
      id={`announcement-${announcement.id}`}
      className={`group flex gap-3 px-4 py-2.5 scroll-mt-24 sm:px-6 lg:px-8 ${announcement.isPinned ? "bg-amber-50/60 hover:bg-amber-50" : "hover:bg-slate-100/70"}`}
    >
      <UserAvatar
        user={{ displayName: author, photoURL: announcement.uploadedBy?.photoURL }}
        profileId={announcement.uploadedBy?.id}
        className="mt-0.5 h-9 w-9 rounded-md text-sm"
      />

      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <UserLink userId={announcement.uploadedBy?.id} className="text-[14px] font-bold text-slate-900">{author}</UserLink>
          {date && (
            <time dateTime={date.toISOString()} title={date.toLocaleString()} className="text-xs text-slate-500">
              {timeLabel(date)}
            </time>
          )}
          {isEdited(announcement) && <span className="text-[11px] text-slate-400">(edited)</span>}
          {type && (
            <span className="rounded border border-slate-200 bg-white px-1.5 text-[11px] font-medium capitalize text-slate-600">{type}</span>
          )}
          {announcement.isPinned && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
              <Pin size={11} className="rotate-45" aria-hidden="true" />
              Pinned
            </span>
          )}
        </header>

        <h2 className="mt-0.5 text-[15px] font-semibold leading-snug text-slate-900">{announcement.title}</h2>
        {announcement.description && (
          <p className="mt-1 whitespace-pre-line break-words text-[14px] leading-relaxed text-slate-700">
            <Linkified text={announcement.description} />
          </p>
        )}

        {hasAttachment && <Attachment url={announcement.fileURL} path={announcement.filePath} />}
      </div>
    </article>
  );
}

function Linkified({ text }) {
  return text.split(URL_PATTERN).map((part, index) =>
    index % 2 === 1 ? (
      <a key={index} href={part} target="_blank" rel="noopener noreferrer" className="break-all text-blue-700 hover:underline">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

function Attachment({ url, path }) {
  const kind = fileKind(path);
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2.5 flex max-w-md items-center gap-3 rounded-lg border border-slate-200 bg-white p-2.5 pr-3 transition-colors hover:border-slate-300 hover:bg-slate-50"
    >
      <span className={`flex h-10 w-11 shrink-0 items-center justify-center rounded-md border text-[10px] font-bold tracking-wide ${FILE_KIND_STYLES[kind]}`}>
        {kind}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-slate-900">{fileName(path) || "Attachment"}</span>
        <span className="block text-xs text-slate-500">Open circular</span>
      </span>
      <ArrowUpRight size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
    </a>
  );
}
