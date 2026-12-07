import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { COVER_PATTERN, getCourseCover } from "./courseCover";

// Google Classroom-style course card: coloured cover with the course name, code and instructor,
// then a short description and the credits.
export default function CourseCard({ course }) {
  const { background, Icon } = getCourseCover(course.courseCode);
  const credits = Number(course.credits);

  return (
    <Link
      to={`/dashboard/courses/${course.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      <div
        className="relative h-28 overflow-hidden px-4 py-3 text-white"
        style={{ backgroundImage: `${COVER_PATTERN}, ${background}`, backgroundSize: "14px 14px, 100% 100%" }}
      >
        <Icon
          size={88}
          strokeWidth={1.25}
          className="pointer-events-none absolute -bottom-4 -right-3 text-white/20 transition-transform duration-300 group-hover:scale-105"
          aria-hidden="true"
        />
        <h2 className="relative line-clamp-2 text-[17px] font-semibold leading-snug drop-shadow-sm">{course.name}</h2>
        <p className="relative mt-0.5 text-xs font-medium text-white/85">{course.courseCode}</p>
        {course.instructor && (
          <p className="absolute bottom-3 left-4 right-20 truncate text-[13px] text-white/90">{course.instructor}</p>
        )}
      </div>

      <div className="flex flex-1 flex-col px-4 py-3">
        <p className={`line-clamp-2 text-[13px] leading-relaxed ${course.description ? "text-slate-600" : "text-slate-400"}`}>
          {course.description || "No description yet."}
        </p>
        <div className="mt-auto flex items-center justify-between pt-4 text-xs">
          <span className="font-medium text-slate-500">
            {Number.isFinite(credits) ? `${credits} ${credits === 1 ? "credit" : "credits"}` : ""}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-slate-500 group-hover:text-slate-900">
            Open
            <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white" aria-hidden="true">
      <div className="h-28 animate-pulse bg-slate-200" />
      <div className="space-y-2 px-4 py-3">
        <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
        <div className="mt-4 h-3 w-16 animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  );
}
