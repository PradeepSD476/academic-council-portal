import { Link } from "react-router-dom";
import { Mail, ArrowUp } from "lucide-react";
import { FaInstagram, FaLinkedinIn } from "react-icons/fa";

// Public-site footer in the institute-website style: identity block on the left, three link
// columns, and a slim bottom bar with a back-to-top button.

const COLUMNS = [
  {
    heading: "Quick Finds",
    links: [
      { name: "Courses & PYQs", to: "/dashboard/courses" },
      { name: "Career Vault", to: "/dashboard/career-vault" },
      { name: "Research Vault", to: "/dashboard/research-vault" },
      { name: "Doubt Forum", to: "/dashboard/doubts" },
      { name: "Level Up Roadmaps", to: "/dashboard/level-up" },
      { name: "Important Documents", to: "/dashboard/documents" },
      { name: "Scholarships & Finance", to: "/dashboard/finance-vault" },
    ],
  },
  {
    heading: "The Council",
    links: [
      { name: "Council Wings", to: "/wings" },
      { name: "ACC Team", to: "/team" },
      { name: "Academic Administrators", to: "/administrators" },
      { name: "Student Mentorship Programme", href: "/smp/" },
      { name: "FAQs", to: "/faq" },
      { name: "Portal Developers", to: "/devs" },
    ],
  },
  {
    heading: "Institute Links",
    links: [
      { name: "IIT Patna", href: "https://www.iitp.ac.in", external: true },
      { name: "Academic Section", href: "https://academics.iitp.ac.in", external: true },
      { name: "IITP Moodle", href: "https://ais.iitp.ac.in/moodle/", external: true },
      { name: "AIS Portal", href: "https://ais.iitp.ac.in/", external: true },
    ],
  },
];

const SOCIAL = [
  { label: "ACC on Instagram", href: "https://www.instagram.com/iitpatna_acc/", icon: FaInstagram },
  { label: "ACC on LinkedIn", href: "https://www.linkedin.com/company/academic-and-career-council-acc/", icon: FaLinkedinIn },
  { label: "Email the council at acc_ug@iitp.ac.in", href: "mailto:acc_ug@iitp.ac.in", icon: Mail },
];

const linkClass = "text-[14.5px] text-slate-300 transition-colors hover:text-white";

function FooterLink({ link }) {
  if (link.to) return <Link to={link.to} className={linkClass}>{link.name}</Link>;
  return link.external
    ? <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>{link.name}</a>
    : <a href={link.href} className={linkClass}>{link.name}</a>;
}

function Footer() {
  const toTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer className="mt-auto bg-[linear-gradient(135deg,#0b1730_0%,#13264a_55%,#0e1b36_100%)] text-slate-300">
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-12">
        {/* Identity */}
        <div className="flex flex-col items-center text-center sm:col-span-2 lg:col-span-1">
          <img src="/logo.png" alt="" className="h-24 w-auto object-contain" />
          <p lang="hi" className="font-hindi mt-4 text-[15px] text-slate-200">शैक्षणिक एवं कैरियर परिषद्</p>
          <p className="mt-0.5 text-[15px] font-semibold text-white">Academic &amp; Career Council</p>
          <p className="mt-2 text-[13px] text-slate-400">Students' Gymkhana, IIT Patna</p>
          <p className="text-[13px] text-slate-400">Bihta, Patna, Bihar - 801106, India</p>
          <ul className="mt-5 flex items-center gap-2.5">
            {SOCIAL.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  {...(item.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  aria-label={item.label}
                  title={item.label}
                  className="inline-flex h-10 w-10 items-center justify-center border border-white/15 text-slate-300 transition-colors hover:border-white/40 hover:text-white"
                >
                  <item.icon className="h-4 w-4" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.heading} aria-label={col.heading}>
            <h3 className="flex items-center gap-3 text-[13px] font-semibold uppercase tracking-[0.25em] text-slate-300">
              <span className="h-px w-6 bg-slate-500" aria-hidden="true" />
              {col.heading}
            </h3>
            <ul className="mt-5 space-y-2.5">
              {col.links.map((link) => <li key={link.name}><FooterLink link={link} /></li>)}
            </ul>
          </nav>
        ))}
      </div>

      {/* Bottom bar */}
      <div className="mx-auto max-w-[1280px] px-6 lg:px-12">
        <div className="flex items-center justify-between gap-4 border-t border-slate-500/50 py-5">
          <p className="text-[12.5px] text-slate-400">
            &copy; {new Date().getFullYear()} Academic &amp; Career Council, IIT Patna. Developed by the{" "}
            <Link to="/devs" className="font-semibold text-white hover:underline">ACC Web Team</Link>
          </p>
          <button
            type="button"
            onClick={toTop}
            aria-label="Back to top"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-white/15 text-slate-300 transition-colors hover:border-white/40 hover:text-white"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
