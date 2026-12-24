import { useCallback, useEffect, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

// Home page photo gallery (campus photos only). To change the slides, edit this list: put
// 1920x768 images in public/gallery/; keep the subject in the middle 70% of the width, since
// phones crop the sides. `alt` describes the photo for screen readers; nothing is drawn on it.
const SLIDES = [
  { src: "/gallery/admin-canopy.webp", alt: "Administration building entrance under its glass canopy, with gardens in front" },
  { src: "/gallery/academic-block.webp", alt: "Academic block and trees against the sky" },
  { src: "/gallery/admin-side.webp", alt: "Side view of the administration building from the campus road" },
  { src: "/gallery/library-front.webp", alt: "Front of the library building with students walking past" },
];

const INTERVAL_MS = 5000;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function HeroGallery() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = SLIDES.length;

  const go = useCallback((i) => setIndex((i + count) % count), [count]);

  useEffect(() => {
    if (paused || count < 2 || prefersReducedMotion()) return undefined;
    const t = setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => clearTimeout(t);
  }, [index, paused, count, go]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Photo gallery"
      className="relative h-[clamp(240px,40vw,720px)] w-full overflow-hidden bg-slate-900"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {SLIDES.map((s, i) => (
        <img
          key={s.src}
          src={s.src}
          alt={i === index ? s.alt : ""}
          aria-hidden={i !== index}
          loading={i === 0 ? "eager" : "lazy"}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${i === index ? "opacity-100" : "opacity-0"}`}
        />
      ))}

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous photo"
            className="absolute left-2 top-1/2 -translate-y-1/2 p-2 text-white/70 drop-shadow transition-colors hover:text-white sm:left-4"
          >
            <FiChevronLeft className="text-3xl sm:text-4xl" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next photo"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-white/70 drop-shadow transition-colors hover:text-white sm:right-4"
          >
            <FiChevronRight className="text-3xl sm:text-4xl" />
          </button>

          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2.5 sm:bottom-4">
            {SLIDES.map((s, i) => (
              <button
                key={s.src}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show photo ${i + 1} of ${count}`}
                aria-current={i === index}
                className={`h-3.5 w-3.5 rounded-full border border-slate-300/80 shadow transition-colors sm:h-4 sm:w-4 ${i === index ? "bg-white" : "bg-white/55 hover:bg-white/80"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
