import { COVER_PATTERN, getCourseCover } from "./courseCover";

// The course's cover banner (same look as its My Courses card) and its description.
export default function CourseHeader({ course }) {
  const { background, Icon } = getCourseCover(course.courseCode);
  const credits = Number(course.credits);
  const meta = [
    course.courseCode,
    course.instructor,
    Number.isFinite(credits) ? `${credits} ${credits === 1 ? "credit" : "credits"}` : null,
  ].filter(Boolean);

  return (
    <header>
      <div
        className="relative overflow-hidden rounded-xl px-5 py-6 text-white sm:px-7 sm:py-8"
        style={{ backgroundImage: `${COVER_PATTERN}, ${background}`, backgroundSize: "14px 14px, 100% 100%" }}
      >
        <Icon size={140} strokeWidth={1.1} className="pointer-events-none absolute -bottom-8 -right-4 text-white/15" aria-hidden="true" />
        <h1 className="relative text-2xl font-semibold tracking-tight drop-shadow-sm sm:text-3xl">{course.name}</h1>
        <p className="relative mt-2 text-[13px] text-white/90">{meta.join(" · ")}</p>
      </div>
      {course.description && (
        <p className="mt-3 line-clamp-3 max-w-3xl px-1 text-[13px] leading-relaxed text-slate-600">{course.description}</p>
      )}
    </header>
  );
}

export function CourseHeaderSkeleton() {
  return <div className="h-32 animate-pulse rounded-xl bg-slate-200" aria-hidden="true" />;
}
