import { useMemo } from "react";
import { Link } from "react-router-dom";
import UserLink from "../../../components/profile/UserLink";
import { experiencePath, plainText, shortDate, typeLabel } from "../../CareerVault/experiences";

// A published Career Vault experience on a company page: title (opens the full post), author,
// date and type, then a two-line preview of the text.
export default function ExperienceCard({ experience }) {
  const preview = useMemo(() => plainText(experience.description), [experience.description]);
  const type = typeLabel(experience.experienceType);
  return (
    <article className="py-4">
      <p className="text-xs text-slate-500">
        <UserLink userId={experience.uploadedById} className="font-medium text-slate-700">{experience.authorName}</UserLink>
        <span aria-hidden="true"> · </span>
        <time dateTime={experience.createdAt}>{shortDate(experience.createdAt)}</time>
        {type && <><span aria-hidden="true"> · </span>{type}</>}
        {experience.domain && <><span aria-hidden="true"> · </span>{experience.domain}</>}
      </p>
      <h3 className="mt-0.5 text-[15px] font-semibold leading-snug text-slate-900">
        <Link to={experiencePath(experience.id)} className="hover:text-[var(--color-secondary)]">{experience.title}</Link>
      </h3>
      {preview && <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{preview}</p>}
    </article>
  );
}
