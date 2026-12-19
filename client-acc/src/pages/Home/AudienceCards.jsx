import { Link } from "react-router-dom";
import { GraduationCap, Presentation, Compass } from "lucide-react";

// "Where do I start?" shortcuts under the home page intro. Dashboard links send signed-out
// visitors to login first and bring them back afterwards.
const CARDS = [
  {
    title: "For Students",
    text: "Courses, resources, Career Vault, Doubt Forum and roadmaps in one place.",
    to: "/dashboard/courses",
    Icon: GraduationCap,
  },
  {
    title: "For Faculty",
    text: "Manage your courses and share course files with your students.",
    to: "/dashboard/courses",
    Icon: Presentation,
  },
  {
    title: "For Visitors",
    text: "Explore the council's wings, the team and frequently asked questions.",
    to: "/wings",
    Icon: Compass,
  },
];

export default function AudienceCards() {
  return (
    <ul className="mx-auto grid max-w-[1280px] grid-cols-1 gap-5 px-4 py-10 sm:px-6 md:grid-cols-3 md:gap-8 lg:gap-14 lg:px-12">
      {CARDS.map((card) => (
        <li key={card.title}>
          <Link
            to={card.to}
            className="group flex h-full items-center gap-5 rounded-md border border-slate-300 bg-white px-6 py-6 shadow-[0_1px_3px_rgba(15,23,42,0.12)] transition hover:border-slate-400 hover:shadow-[0_4px_12px_rgba(15,23,42,0.12)]"
          >
            <card.Icon className="h-12 w-12 shrink-0 text-slate-800" strokeWidth={1.4} aria-hidden="true" />
            <span>
              <span className="block text-[17px] font-medium text-slate-900 group-hover:text-[#0b5394]">{card.title}</span>
              <span className="mt-0.5 block text-[13.5px] leading-snug text-slate-500">{card.text}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
