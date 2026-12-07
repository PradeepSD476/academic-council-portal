import { useState } from "react";
import { initials } from "../researchVault";

// A faculty member's photo, or their initials (without "Dr." / "Prof.") when there is none.
export default function FacultyAvatar({ name, photoUrl, className = "h-10 w-10 text-sm" }) {
  const [failed, setFailed] = useState(false);
  if (photoUrl && !failed) {
    return <img src={photoUrl} alt="" onError={() => setFailed(true)} className={`shrink-0 rounded-full border border-slate-200 object-cover ${className}`} />;
  }
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full border border-sky-100 bg-sky-50 font-semibold text-sky-700 ${className}`}>
      {initials(name)}
    </span>
  );
}
