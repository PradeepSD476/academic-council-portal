import HeroGallery from "./HeroGallery";
import AudienceCards from "./AudienceCards";
import FAQs from "./FAQs";
import PastEvents from "./PastEvents";
import SuccessStories from "./SuccessStories";
import TabSection from "./TabSection";
import ChatbotButton from "../../components/chatbot/ChatbotButton";

const Home = () => {
  return (
    <div className="min-h-screen text-slate-900 bg-[#F8FAFC]">
      {/* ─── Photo Gallery ──────────────────────────────────────── */}
      <HeroGallery />

      {/* ─── Intro & audience shortcuts ───────────────────────── */}
      <section className="border-b border-slate-200 bg-white">
        <p className="mx-auto max-w-4xl px-4 pt-8 text-center text-[15px] leading-relaxed text-slate-700 sm:px-6 sm:text-base">
          Under the Students' Gymkhana, we are dedicated to empowering students with all their academic, research, and career needs. Whether you are an undergraduate or postgraduate student, we are here to assist you in achieving your goals.
        </p>
        <AudienceCards />
      </section>

      {/* ─── Mission & Vision Sections ──────────────────────────── */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 pt-10 sm:pt-14 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Mission Card */}
          <div className="academic-card rounded-2xl p-6 sm:p-8 space-y-4">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block">
              Our Mission
            </span>
            <h2 className="text-2xl font-bold text-slate-950 tracking-tight">
              Pioneering Academic &amp; Career Leadership
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Our mission is to create an ecosystem where every student can identify their potential and pursue excellence in academics, research, and professional growth through mentorship, collaboration, and continuous learning.
            </p>
            <div className="pt-2 flex flex-wrap gap-2">
              {["Mentorship & Guidance", "Research Incubation", "Career Pathways"].map((tag, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-xs font-medium border border-slate-200 flex items-center gap-1.5"
                >
                  <span className="text-blue-600 font-bold">✓</span>
                  <span>{tag}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Vision Card */}
          <div className="academic-card rounded-2xl p-6 sm:p-8 space-y-4">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block">
              Our Vision
            </span>
            <h2 className="text-2xl font-bold text-slate-950 tracking-tight">
              Shaping Global Thinkers &amp; Innovators
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              We envision IIT Patna as an institutional hub of academic excellence, innovation, and professional growth — where students evolve into leaders, researchers, and global contributors through continuous learning and collaboration.
            </p>
            <div className="pt-2 flex flex-wrap gap-2">
              {["Global Network", "Industry Connect", "Continuous Excellence"].map((tag, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-xs font-medium border border-slate-200 flex items-center gap-1.5"
                >
                  <span className="text-blue-600 font-bold">✦</span>
                  <span>{tag}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Focus Areas / Tabs ─────────────────────────────────── */}
      <TabSection />

      {/* ─── Past Events ────────────────────────────────────────── */}
      <PastEvents />

      {/* ─── Success Stories ────────────────────────────────────── */}
      <SuccessStories />

      {/* ─── FAQs ───────────────────────────────────────────────── */}
      <FAQs />

      {/* ─── Floating Chatbot ───────────────────────────────────── */}
      <ChatbotButton />
    </div>
  );
};

export default Home;


