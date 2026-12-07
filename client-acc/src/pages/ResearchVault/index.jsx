import { useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import VaultHeader from "./components/VaultHeader";
import { UnfollowDialog } from "./components/common";
import { PRIMARY } from "./components/ui";
import { SECTIONS, facultyPath, questionsPath } from "./researchVault";
import { useFollows } from "./useFollows";
import { useVaultData } from "./useVaultData";
import ExperiencesSection from "./sections/ExperiencesSection";
import FacultySection from "./sections/FacultySection";
import FollowingSection from "./sections/FollowingSection";
import PositionsSection from "./sections/PositionsSection";
import ResourcesSection from "./sections/ResourcesSection";

const SECTION_VIEWS = {
  faculty: FacultySection,
  experiences: ExperiencesSection,
  resources: ResourcesSection,
  positions: PositionsSection,
  following: FollowingSection,
};

const ACTIONS = {
  experiences: "Share an experience",
  resources: "Submit a resource",
};

// Research Vault home. The tab lives in the URL (?section=…); each tab is its own component
// and shares the area/faculty lookups and the student's follows.
export default function ResearchVault() {
  const [params] = useSearchParams();
  const requested = params.get("section");
  const data = useVaultData();
  const follows = useFollows(data.areas);
  const [formFor, setFormFor] = useState(null); // the tab whose "new" form is open

  // Older links: the discussions tab has its own page, and faculty deep links open the profile.
  if (requested === "discussions") return <Navigate to={questionsPath} replace />;
  const facultyId = Number(params.get("faculty"));
  if (facultyId) return <Navigate to={facultyPath(facultyId)} replace />;

  const section = SECTIONS.includes(requested) ? requested : "faculty";
  const View = SECTION_VIEWS[section];
  const actionLabel = ACTIONS[section];

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-12">
      <VaultHeader
        active={section}
        action={actionLabel && (
          <button type="button" onClick={() => setFormFor(section)} className={PRIMARY}>
            <Plus size={15} aria-hidden="true" /> {actionLabel}
          </button>
        )}
      />
      <View key={section} vault={{ ...data, follows }} formOpen={formFor === section} setFormOpen={(open) => setFormFor(open ? section : null)} />
      <UnfollowDialog follows={follows} />
    </div>
  );
}
