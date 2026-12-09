import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowBigUp, Bookmark, MessageSquare } from "lucide-react";
import UserAvatar from "../../components/profile/UserAvatar";
import UserLink from "../../components/profile/UserLink";
import OpenRolesChip from "../Careers/components/OpenRolesChip";
import { authorPhoto, experiencePath, plainText, shortDate, typeLabel } from "./experiences";

// One experience in the list, like a discussion-forum row: author and date, title, a two-line
// preview, then upvotes, comments and tags. The title links to the post page.
export default function ExperienceRow({ experience, me, liked, showCompany, onLike, onBookmark }) {
  const preview = useMemo(() => plainText(experience.description), [experience.description]);
  const type = typeLabel(experience.experienceType);

  return (
    <article className="flex gap-3 border-b border-slate-200 py-4 last:border-b-0">
      <UserAvatar
        user={{ displayName: experience.authorName, photoURL: authorPhoto(experience.authorPhoto, experience.uploadedById, me) }}
        profileId={experience.uploadedById}
        className="mt-0.5 h-8 w-8 rounded-full text-xs"
      />

      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">
          <UserLink userId={experience.uploadedById} className="font-medium text-slate-700">{experience.authorName}</UserLink>
          <span aria-hidden="true"> · </span>
          <time dateTime={experience.createdAt}>{shortDate(experience.createdAt)}</time>
        </p>

        <h2 className="mt-0.5 text-[15px] font-semibold leading-snug text-slate-900">
          <Link to={experiencePath(experience.id)} state={{ experience }} className="hover:text-[var(--color-secondary)] focus-visible:underline focus-visible:outline-none">
            {experience.title}
          </Link>
        </h2>
        {preview && <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{preview}</p>}

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
          <button
            type="button"
            onClick={() => onLike(experience.id)}
            aria-pressed={liked}
            aria-label={liked ? "Remove upvote" : "Upvote"}
            className={`inline-flex items-center gap-1 rounded-md cursor-pointer hover:text-slate-900 ${liked ? "font-semibold text-[var(--color-secondary)]" : ""}`}
          >
            <ArrowBigUp size={16} fill={liked ? "currentColor" : "none"} strokeWidth={liked ? 0 : 1.5} aria-hidden="true" />
            {experience.likes}
          </button>
          <Link to={`${experiencePath(experience.id)}#comments`} state={{ experience }} className="inline-flex items-center gap-1 hover:text-slate-900" aria-label={`${experience.commentCount} comments`}>
            <MessageSquare size={14} aria-hidden="true" />
            {experience.commentCount}
          </Link>

          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{experience.domain || "Uncategorized"}</span>
          {type && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{type}</span>}
          {showCompany && experience.company && <OpenRolesChip company={experience.company} count={experience.openRoles} />}

          <button
            type="button"
            onClick={() => onBookmark(experience.id)}
            aria-pressed={experience.isBookmarked}
            aria-label={experience.isBookmarked ? "Remove bookmark" : "Bookmark"}
            title={experience.isBookmarked ? "Remove bookmark" : "Bookmark"}
            className={`ml-auto rounded-md p-1 cursor-pointer hover:bg-slate-100 hover:text-slate-900 ${experience.isBookmarked ? "text-[var(--color-secondary)]" : ""}`}
          >
            <Bookmark size={15} fill={experience.isBookmarked ? "currentColor" : "none"} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
