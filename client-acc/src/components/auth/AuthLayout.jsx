import { useState } from "react";
import ChristmasOnly from "../seasonal/ChristmasOnly";

// Login / sign-up shell: a photo panel on the left (large screens only) and the form on the right.
// Photos live in public/auth/. If one is missing, the panel falls back to the primary colour.
export default function AuthLayout({ image, imageAlt = "", caption, credit, children }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = image && failedSrc !== image;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-canvas)] px-4 pt-24 pb-16">
      <div className="relative w-full max-w-5xl">
        <ChristmasOnly>
          <img
            src="/seasonal/santa-friends.webp"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -bottom-10 z-10 hidden w-[150px] select-none lg:block"
          />
        </ChristmasOnly>
        <div className="grid w-full overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-2">
          <div className="relative hidden min-h-[580px] bg-[var(--color-primary)] lg:block">
            {showImage && (
              <img
                key={image}
                src={image}
                alt={imageAlt}
                onError={() => setFailedSrc(image)}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-primary)]/90 via-[var(--color-primary)]/25 to-transparent" />
            <ChristmasOnly>
              <img
                src="/seasonal/garland.webp"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -left-10 w-[78%] max-w-none select-none"
              />
            </ChristmasOnly>
            {credit && showImage && (
              <p className="absolute top-3 right-4 text-[10px] text-white/60">{credit}</p>
            )}
            {caption && (
              <div className="absolute inset-x-0 bottom-0 p-8 text-white">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/70">IIT Patna · Academic Council</p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight">{caption.title}</h2>
                {caption.text && <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-white/80">{caption.text}</p>}
              </div>
            )}
          </div>

          <div className="flex items-center p-6 sm:p-10">
            <div className="mx-auto w-full max-w-sm">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
