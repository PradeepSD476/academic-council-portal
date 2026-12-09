import React, { useContext } from "react";
import VerifyRoll from "./pages/Login/VerifyRoll.jsx";
import PendingApproval from "./pages/Login/PendingApproval.jsx";
import { BrowserRouter, Routes, Route, useLocation, Navigate, Link } from "react-router-dom";
import AuthContext from "./context/auth/authContext.jsx";
import {
  ALL_ROLES,
  ADMIN_ROLES,
  OVERVIEW_ADMIN_ROLES,
  COURSE_ADMIN_ROLES,
  USER_VIEW_ROLES,
  ANNOUNCEMENT_ADMIN_ROLES,
  DOCUMENTS_ADMIN_ROLES,
  CAREER_ADMIN_ROLES,
  FINANCE_ADMIN_ROLES,
  RESEARCH_ADMIN_ROLES,
  ROADMAP_ADMIN_ROLES,
  DOUBT_ADMIN_ROLES,
  getRoleDefaultPath,
} from "./config/roles.js";
import Navbar from "./components/layout/navbar.jsx";
import Footer from "./components/layout/footer.jsx";
import AuroraBackground from "./components/layout/AuroraBackground.jsx";
import SmoothScroll from "./components/layout/SmoothScroll.jsx";
import Home from "./pages/Home/page.jsx";
import AccTeam from "./pages/Team/page.jsx";
import WingPage from "./pages/Wing/page.jsx";
import Wings from "./pages/Wings/page.jsx";
import AuthState from "./context/auth/authState.jsx";
import DashboardLayout from "./layout/DashboardLayout.jsx";
import MyCourses from "./pages/student/MyCourses.jsx";
import Announcements from "./pages/student/Announcements.jsx";
import ImportantDocuments from "./pages/student/ImportantDocuments.jsx";
import UserProfile from "./pages/Profile/UserProfile.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import ManageCourses from "./pages/admin/ManageCourses.jsx";
import ManageUsers from "./pages/admin/ManageUsers.jsx";
import ManageResources from "./pages/admin/ManageResources.jsx";
import ManageAnnouncement from "./pages/admin/ManageAnnouncement.jsx";
import ManageDocuments from "./pages/admin/ManageDocuments.jsx";
import { Toaster } from "react-hot-toast";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import CoursePage from "./pages/student/courses/CoursePage.jsx";
import SignIn from "./pages/Login/page.jsx";
import SignUp from "./pages/Signup/page.jsx";
import DevTeam from "./pages/Developers/page.jsx";
import AdminTeam from "./pages/adminSection/page.jsx";
import ExperiencesPage from "./pages/CareerVault/ExperiencesPage.jsx";
import ExperiencePage from "./pages/CareerVault/ExperiencePage.jsx";
import ShareExperiencePage from "./pages/CareerVault/ShareExperiencePage.jsx";
import JobsPage from "./pages/Careers/JobsPage.jsx";
import JobDetailPage from "./pages/Careers/JobDetailPage.jsx";
import CompaniesPage from "./pages/Careers/CompaniesPage.jsx";
import CompanyPage from "./pages/Careers/CompanyPage.jsx";
import SavedPage from "./pages/Careers/SavedPage.jsx";
import UnsubscribePage from "./pages/Careers/UnsubscribePage.jsx";
import ManagePost from "./pages/admin/ManagePost.jsx";
import AdminPostEditor from "./components/Editor.jsx";
import FAQPage from "./pages/FAQ/page.jsx";
import FinanceVault from "./pages/FinanceVault/index.jsx";
import ScholarshipDetails from "./pages/FinanceVault/ScholarshipDetails.jsx";
import FinanceDashboard from "./pages/FinanceVault/admin/Dashboard.jsx";
import AddScholarship from "./pages/FinanceVault/admin/AddScholarship.jsx";
import EditScholarship from "./pages/FinanceVault/admin/EditScholarship.jsx";
import RoadmapsPage from "./pages/LevelUp/RoadmapsPage.jsx";
import ChapterPage from "./pages/LevelUp/ChapterPage.jsx";
import ManageRoadmap from "./pages/admin/ManageRoadmap.jsx";
import CareersCompanies from "./pages/admin/careers/Companies.jsx";
import CareersReviewQueue from "./pages/admin/careers/ReviewQueue.jsx";
import CareersManualPosting from "./pages/admin/careers/ManualPosting.jsx";
import CareersSources from "./pages/admin/careers/Sources.jsx";
import CareersOperations from "./pages/admin/careers/Operations.jsx";
import CareersBackfill from "./pages/admin/careers/ExperienceBackfill.jsx";
import CareersAllPostings from "./pages/admin/careers/AllPostings.jsx";
import CareersActivityLog from "./pages/admin/careers/ActivityLog.jsx";
import ResearchVault from "./pages/ResearchVault/index.jsx";
import ResearchVaultAdmin from "./pages/ResearchVault/ResearchVaultAdmin.jsx";
import ResearchQuestionList from "./pages/ResearchVault/ResearchQuestionList.jsx";
import ResearchQuestionDetail from "./pages/ResearchVault/ResearchQuestionDetail.jsx";
import PositionDetail from "./pages/ResearchVault/PositionDetail.jsx";
import ExperienceDetail from "./pages/ResearchVault/ExperienceDetail.jsx";
import FacultyDetail from "./pages/ResearchVault/FacultyDetail.jsx";
import DoubtForum from "./pages/DoubtForum/index.jsx";
import AskDoubt from "./pages/DoubtForum/AskDoubt.jsx";
import DoubtThread from "./pages/DoubtForum/DoubtThread.jsx";
import ManageDoubts from "./pages/admin/ManageDoubts.jsx";
import ProfileSettings from "./pages/Settings/ProfileSettings.jsx";
import NotificationsSettings from "./pages/Settings/NotificationsSettings.jsx";
import ProfilePrompt from "./components/profile/ProfilePrompt.jsx";


const AdminIndexRedirect = () => {
  const { user } = useContext(AuthContext);
  return <Navigate to={getRoleDefaultPath(user?.role)} replace />;
};

const NotFoundPage = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center p-10 text-center gap-4">
    <h1 className="text-3xl font-extrabold text-slate-900">404</h1>
    <p className="text-slate-500 text-sm">The page you are looking for does not exist.</p>
    <Link
      to="/"
      className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
    >
      Go Home
    </Link>
  </div>
);

// Settings pages, mounted under both /dashboard and /admin so admins keep their current view.
const settingsRoutes = (
  <Route path="settings">
    <Route index element={<Navigate to="profile" replace />} />
    <Route path="profile" element={<ProfileSettings />} />
    <Route path="notifications" element={<NotificationsSettings />} />
  </Route>
);

// Read-only profiles, also mounted under both /dashboard and /admin.
const profileRoutes = <Route path="users/:id" element={<UserProfile />} />;

const AppRoutes = () => {
  return (
    <Routes>
      {/* public route  */}
      <Route path="/" element={<Home />} />
      <Route path="/team" element={<AccTeam />} />
      <Route path="/devs" element={<DevTeam />} />
      <Route path="/administrators" element={<AdminTeam />} />
      <Route path="/wing/:wingId" element={<WingPage />} />
      <Route path="/wings" element={<Wings />} />
      <Route path="/faq" element={<FAQPage />} />
      <Route path="/alerts/unsubscribe" element={<UnsubscribePage />} />
      <Route path="/login" element={<SignIn />} />
      <Route path="/register" element={<SignUp />} />
      <Route path="/login-with-roll" element={<VerifyRoll />} />
      <Route path="/pending-approval" element={<PendingApproval />} />
      {/* Profile now lives in dashboard settings; keep old /profile links working. */}
      <Route path="/profile" element={<Navigate to="/dashboard/settings/profile" replace />} />

      {/* student  */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute roles={ALL_ROLES}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="courses" replace />} />
        <Route path="courses" element={<MyCourses />} />
        <Route path="courses/:id" element={<CoursePage />} />
        <Route path="courses/:id/:key" element={<CoursePage />} />
     <Route path="announcements" element={<Announcements />} />
        <Route path="documents" element={<ImportantDocuments />} />

<Route path="career-vault" element={<ExperiencesPage />} />
<Route path="career-vault/experiences/:id" element={<ExperiencePage />} />
<Route path="career-vault/share" element={<ShareExperiencePage />} />
<Route path="career-vault/jobs" element={<JobsPage />} />
<Route path="career-vault/jobs/:id" element={<JobDetailPage />} />
<Route path="career-vault/companies" element={<CompaniesPage />} />
<Route path="career-vault/companies/:slug" element={<CompanyPage />} />
<Route path="career-vault/saved" element={<SavedPage />} />

<Route path="finance-vault" element={<FinanceVault />} />
<Route path="research-vault" element={<ResearchVault />} />
<Route path="research-vault/questions" element={<ResearchQuestionList />} />
<Route path="research-vault/questions/:questionId" element={<ResearchQuestionDetail />} />
<Route path="research-vault/positions/:positionId" element={<PositionDetail />} />
<Route path="research-vault/faculty/:facultyId" element={<FacultyDetail />} />
          <Route path="research-vault/experiences/:experienceId" element={<ExperienceDetail />} />

<Route
  path="finance-vault/:id"
  element={<ScholarshipDetails />}
/>

{settingsRoutes}
        {profileRoutes}
<Route path="level-up" element={<RoadmapsPage />} />
<Route path="level-up/:roadmapSlug/:chapterSlug" element={<ChapterPage />} />

        {/* ACC Wiki: doubt forum */}
        <Route path="doubts" element={<DoubtForum />} />
        <Route path="doubts/ask" element={<AskDoubt />} />
        <Route path="doubts/:id" element={<DoubtThread />} />
        <Route path="doubts/:id/edit" element={<AskDoubt />} />
      </Route>

      {/* admin  */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={ADMIN_ROLES}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminIndexRedirect />} />

        <Route
          path="research-vault"
          element={
            <ProtectedRoute roles={RESEARCH_ADMIN_ROLES}>
              <ResearchVaultAdmin />
            </ProtectedRoute>
          }
        />
        <Route
          path="research-vault/experiences/:experienceId"
          element={
            <ProtectedRoute roles={RESEARCH_ADMIN_ROLES}>
              <ExperienceDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="dashboard"
          element={
            <ProtectedRoute roles={OVERVIEW_ADMIN_ROLES}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="manage-courses"
          element={
            <ProtectedRoute roles={COURSE_ADMIN_ROLES}>
              <ManageCourses />
             </ProtectedRoute>
          }
        />
        <Route
          path="manage-users"
          element={
            <ProtectedRoute roles={USER_VIEW_ROLES}>
              <ManageUsers />
             </ProtectedRoute>
          }
        />
        <Route
          path="manage-resources"
          element={
            <ProtectedRoute roles={COURSE_ADMIN_ROLES}>
              <ManageResources />
             </ProtectedRoute>
          }
        />
        <Route
          path="manage-announcements"
          element={
            <ProtectedRoute roles={ANNOUNCEMENT_ADMIN_ROLES}>
              <ManageAnnouncement />
            </ProtectedRoute>
          }
        />
        <Route
          path="documents"
          element={
            <ProtectedRoute roles={DOCUMENTS_ADMIN_ROLES}>
              <ManageDocuments />
            </ProtectedRoute>
          }
        />
        <Route
          path="manage-posts"
          element={
            <ProtectedRoute roles={CAREER_ADMIN_ROLES}>
              <ManagePost />
            </ProtectedRoute>
          }
        />
        <Route
          path="editor"
          element={
            <ProtectedRoute roles={CAREER_ADMIN_ROLES}>
              <AdminPostEditor />
            </ProtectedRoute>
          }
        />
         <Route
  path="finance-vault"
  element={
    <ProtectedRoute roles={FINANCE_ADMIN_ROLES}>
      <FinanceDashboard />
    </ProtectedRoute>
  }
/>

<Route
  path="finance-vault/add"
  element={
    <ProtectedRoute roles={FINANCE_ADMIN_ROLES}>
      <AddScholarship />
    </ProtectedRoute>
  }
/>

<Route
  path="finance-vault/edit/:id"
  element={
    <ProtectedRoute roles={FINANCE_ADMIN_ROLES}>
      <EditScholarship />
    </ProtectedRoute>
  }
/>
<Route
  path="level-up"
  element={
    <ProtectedRoute roles={ROADMAP_ADMIN_ROLES}>
      <ManageRoadmap />
    </ProtectedRoute>
  }
/>
<Route
  path="careers/companies"
  element={
    <ProtectedRoute roles={CAREER_ADMIN_ROLES}>
      <CareersCompanies />
    </ProtectedRoute>
  }
/>
<Route
  path="careers/review"
  element={
    <ProtectedRoute roles={CAREER_ADMIN_ROLES}>
      <CareersReviewQueue />
    </ProtectedRoute>
  }
/>
<Route
  path="careers/postings"
  element={
    <ProtectedRoute roles={CAREER_ADMIN_ROLES}>
      <CareersAllPostings />
    </ProtectedRoute>
  }
/>
<Route
  path="careers/new"
  element={
    <ProtectedRoute roles={CAREER_ADMIN_ROLES}>
      <CareersManualPosting />
    </ProtectedRoute>
  }
/>
<Route
  path="careers/sources"
  element={
    <ProtectedRoute roles={CAREER_ADMIN_ROLES}>
      <CareersSources />
    </ProtectedRoute>
  }
/>
<Route
  path="careers/activity"
  element={
    <ProtectedRoute roles={CAREER_ADMIN_ROLES}>
      <CareersActivityLog />
    </ProtectedRoute>
  }
/>
<Route
  path="careers/ops"
  element={
    <ProtectedRoute roles={CAREER_ADMIN_ROLES}>
      <CareersOperations />
    </ProtectedRoute>
  }
/>
<Route
  path="careers/backfill"
  element={
    <ProtectedRoute roles={CAREER_ADMIN_ROLES}>
      <CareersBackfill />
    </ProtectedRoute>
  }
/>
        <Route
          path="manage-doubts"
          element={
            <ProtectedRoute roles={DOUBT_ADMIN_ROLES}>
              <ManageDoubts />
            </ProtectedRoute>
          }
        />
        {settingsRoutes}
        {profileRoutes}
      </Route>
      <Route path="*" element={<NotFoundPage />} />
     
    </Routes>
  );
};

const AppContent = () => {
  const location = useLocation();
  const overlapPages = ["/", "/wings", "/team", "/administrators", "/devs", "/faq", "/login", "/register", "/login-with-roll"];
  const isOverlap = overlapPages.includes(location.pathname) || location.pathname.startsWith("/wing/");
  const isDashboard = location.pathname.startsWith("/dashboard") || location.pathname.startsWith("/admin");

  return (
    <div className="flex flex-col min-h-screen text-slate-900 selection:bg-blue-200 selection:text-slate-900 relative">
      <AuroraBackground />
      <Navbar />

      <main className={`grow ${isOverlap ? "" : "pt-16"}`}>
        <Toaster position="top-right" />
        <ProfilePrompt />
        <AppRoutes />
      </main>

      {!isDashboard && <Footer />}
    </div>
  );
};

const App = () => {
  return (
    <BrowserRouter>
      <SmoothScroll>
        <AuthState>
          <AppContent />
        </AuthState>
      </SmoothScroll>
    </BrowserRouter>
  );
};

export default App;
