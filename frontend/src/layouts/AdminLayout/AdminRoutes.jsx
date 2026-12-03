import { Navigate, Route, Routes } from "react-router-dom";

import AdminLayout from "./AdminLayout";
import Dashboard from "../../pages/admin/Dashboard";
import Activity from "../../pages/admin/Activity";
import ManageProjects from "../../pages/admin/ManageProjects";
import ProjectEditor from "../../pages/admin/ProjectEditor";
import ManageCategories from "../../pages/admin/ManageCategories";
import ManageMedia from "../../pages/admin/ManageMedia";
import ManageMessages from "../../pages/admin/ManageMessages";
import ManageResume from "../../pages/admin/ManageResume";
import ManageProfile from "../../pages/admin/ManageProfile";
import ManageAbout from "../../pages/admin/ManageAbout";
import ManageSiteSettings from "../../pages/admin/ManageSiteSettings";
import ManageNavigation from "../../pages/admin/ManageNavigation";
import ManageFooter from "../../pages/admin/ManageFooter";
import ManageSeo from "../../pages/admin/ManageSeo";
import Unauthorized from "../../pages/Unauthorized";
import AdminNotFound from "../../pages/NotFound";

/**
 * Eagerly bundles all protected admin sub-routes behind a single lazy
 * boundary in App.jsx. Public visitors never download admin code, while
 * authenticated admins switch between sidebar tabs synchronously on the
 * first click with zero per-tab chunk-loading or Suspense stalls.
 */
export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="activity" element={<Activity />} />
        <Route path="profile" element={<ManageProfile />} />
        <Route path="about" element={<ManageAbout />} />
        <Route path="projects" element={<ManageProjects />} />
        <Route path="projects/new" element={<ProjectEditor />} />
        <Route path="projects/:id/edit" element={<ProjectEditor />} />
        <Route path="categories" element={<ManageCategories />} />
        <Route path="media" element={<ManageMedia />} />
        <Route path="resume" element={<ManageResume />} />
        <Route path="messages" element={<ManageMessages />} />
        <Route path="navigation" element={<ManageNavigation />} />
        <Route path="footer" element={<ManageFooter />} />
        <Route path="seo" element={<ManageSeo />} />
        <Route path="settings" element={<ManageSiteSettings />} />
        <Route path="unauthorized" element={<Unauthorized />} />
        <Route path="*" element={<AdminNotFound />} />
      </Route>
    </Routes>
  );
}
