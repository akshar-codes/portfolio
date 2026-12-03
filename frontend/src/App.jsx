import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";

import { AuthProvider } from "./context/AuthContext";
import { PermissionsProvider } from "./context/PermissionsContext";
import { ConfirmDialogProvider } from "./context/ConfirmDialogContext";
import { GlobalLoadingProvider } from "./context/GlobalLoadingContext";
import ErrorBoundary from "./components/common/ErrorBoundary";
import PrivateRoute from "./components/common/PrivateRoute";
import PublicLayout from "./layouts/PublicLayout";
import { ROUTES } from "./constants/routes";

// Split public pages too: the home route no longer ships the project gallery,
// contact form, and resume editor dependencies in its initial JavaScript.
const Home = lazy(() => import("./pages/public/Home"));
const Services = lazy(() => import("./pages/public/Services"));
const Resume = lazy(() => import("./pages/public/Resume"));
const Work = lazy(() => import("./pages/public/Work"));
const Contact = lazy(() => import("./pages/public/Contact"));

// Admin lazy loads — login stays separate; all protected admin pages share
// one lazy boundary so switching sidebar tabs is instant on the first click.
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminRoutes = lazy(() => import("./layouts/AdminLayout/AdminRoutes"));

const Fallback = () => (
  <div className="admin-shell__loading" role="status" aria-label="Loading page">
    <div className="a-spinner" />
  </div>
);

export default function App() {
  return (
    <ErrorBoundary>
      <ConfirmDialogProvider>
        <GlobalLoadingProvider>
          <AuthProvider>
            <Toaster
              position="top-right"
              richColors
              closeButton
              toastOptions={{
                style: {
                  fontFamily: "var(--ff-poppins, Inter, sans-serif)",
                  fontSize: "14px",
                },
                duration: 4000,
              }}
            />

            <Routes>
              {/* ── PUBLIC ─────────────────────────────────────────── */}
              <Route element={<PublicLayout />}>
                <Route
                  path="/"
                  element={
                    <Suspense fallback={<Fallback />}>
                      <Home />
                    </Suspense>
                  }
                />
                <Route
                  path="/services"
                  element={
                    <Suspense fallback={<Fallback />}>
                      <Services />
                    </Suspense>
                  }
                />
                <Route
                  path="/resume"
                  element={
                    <Suspense fallback={<Fallback />}>
                      <Resume />
                    </Suspense>
                  }
                />
                <Route
                  path="/work"
                  element={
                    <Suspense fallback={<Fallback />}>
                      <Work />
                    </Suspense>
                  }
                />
                <Route
                  path="/contact"
                  element={
                    <Suspense fallback={<Fallback />}>
                      <Contact />
                    </Suspense>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>

              {/* ── ADMIN LOGIN ────────────────────────────────────── */}
              <Route
                path={ROUTES.adminLogin}
                element={
                  <Suspense fallback={<Fallback />}>
                    <AdminLogin />
                  </Suspense>
                }
              />

              {/* ── PROTECTED ADMIN ────────────────────────────────── */}
              <Route
                path={`${ROUTES.adminRoot}/*`}
                element={
                  <PrivateRoute>
                    <PermissionsProvider>
                      <Suspense fallback={<Fallback />}>
                        <AdminRoutes />
                      </Suspense>
                    </PermissionsProvider>
                  </PrivateRoute>
                }
              />
            </Routes>
          </AuthProvider>
        </GlobalLoadingProvider>
      </ConfirmDialogProvider>
    </ErrorBoundary>
  );
}
