
import React, { useEffect, useState } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import type { Session } from "@supabase/supabase-js";
import SubmittedCertificates from "./pages/SubmittedCertificates";
import { supabase } from "./lib/supabase";
import DocumentChecklist from "./pages/DocumentChecklist.tsx";
import SentSMSHistory from "./pages/SentSMSHistory";
import AmendedBRRecords from "./pages/AmendedBRRecords";
// ============================================================
// PAGES
// ============================================================

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import RegistrationForm from "./pages/RegistrationForm";
import RegistrationReview from "./pages/RegistrationReview";
import PartnershipReview from "./pages/PartnershipReview";
import Registrations from "./pages/Registrations";
import Drafts from "./pages/Drafts";
import ReportPage from "./pages/ReportPage";

// ============================================================
// PROTECTED ROUTE
// ============================================================

interface ProtectedRouteProps {
  children: React.ReactElement;
  session: Session | null;
  loading: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  session,
  loading,
}) => {
  // Wait until Supabase checks the current session.
  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#f8fafc",
          color: "#713247",
          fontSize: "16px",
          fontWeight: 600,
        }}
      >
        Checking authentication...
      </div>
    );
  }

  // Redirect unauthenticated users to Login.
  if (!session) {
    return <Navigate to="/" replace />;
  }

  return children;
};

// ============================================================
// APP
// ============================================================

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // ==========================================================
  // CHECK SUPABASE AUTHENTICATION SESSION
  // ==========================================================

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        const {
          data: { session: currentSession },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          throw error;
        }

        if (mounted) {
          setSession(currentSession);
          setLoading(false);
        }
      } catch (error) {
        console.error("Authentication check failed:", error);

        if (mounted) {
          setSession(null);
          setLoading(false);
        }
      }
    };

    initializeAuth();

    // Listen for login, logout and session changes.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        if (mounted) {
          setSession(currentSession);
          setLoading(false);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // ==========================================================
  // APPLICATION ROUTES
  // ==========================================================

  return (
    <BrowserRouter>
      <Routes>

        {/* ==================================================
            LOGIN
            URL: /
            ================================================== */}
<Route
    path="/sent-sms-history"
    element={<SentSMSHistory />}
/>
        <Route
          path="/"
          element={
            loading ? (
              <div
                style={{
                  minHeight: "100vh",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: "#f8fafc",
                  color: "#713247",
                  fontSize: "16px",
                  fontWeight: 600,
                }}
              >
                Checking authentication...
              </div>
            ) : session ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login />
            )
          }
        />

        {/* ==================================================
            DASHBOARD
            URL: /dashboard
            ================================================== */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute session={session} loading={loading}>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* ==================================================
            ALL REGISTRATIONS
            URL: /registrations
            ================================================== */}

            <Route
    path="/amended-br-records"
    element={
        <ProtectedRoute session={session} loading={loading}>
            <AmendedBRRecords />
        </ProtectedRoute>
    }
/>

        <Route
          path="/registrations"
          element={
            <ProtectedRoute session={session} loading={loading}>
              <Registrations />
            </ProtectedRoute>
          }
        />

        

        {/* ==================================================
            CREATE NEW REGISTRATION
            URL: /registration/new
            ================================================== */}

        <Route
          path="/registration/new"
          element={
            <ProtectedRoute session={session} loading={loading}>
              <RegistrationForm />
            </ProtectedRoute>
          }
        />

        {/* ==================================================
            EDIT EXISTING REGISTRATION
            URL: /registration/edit/:id
            ================================================== */}

        <Route
          path="/registration/edit/:id"
          element={
            <ProtectedRoute session={session} loading={loading}>
              <RegistrationForm />
            </ProtectedRoute>
          }
        />
        {/* PARTNERSHIP EDIT */}
<Route
  path="/partnership/edit/:id"
  element={
    <ProtectedRoute session={session} loading={loading}>
      <RegistrationForm />
    </ProtectedRoute>
  }
/>
        <Route
  path="/submitted-certificates"
  element={
    <ProtectedRoute session={session} loading={loading}>
      <SubmittedCertificates />
    </ProtectedRoute>
  }
/>
{/* PARTNERSHIP REGISTRATION REVIEW */}
<Route
  path="/partnership/review/:id"
  element={
    <ProtectedRoute session={session} loading={loading}>
      <PartnershipReview />
    </ProtectedRoute>
  }
/>

        {/* ==================================================
            REGISTRATION REVIEW
            URL: /registration/review/:id
            ================================================== */}

        <Route
          path="/registration/review/:id"
          element={
            <ProtectedRoute session={session} loading={loading}>
              <RegistrationReview />
            </ProtectedRoute>
          }
        />

        {/* ==================================================
            DRAFT REGISTRATIONS
            URL: /drafts
            ================================================== */}

        <Route
          path="/drafts"
          element={
            <ProtectedRoute session={session} loading={loading}>
              <Drafts />
            </ProtectedRoute>
          }
        />

        {/* ==================================================
            REPORT PAGE
            URL: /reports
            ================================================== */}

        <Route
          path="/reports"
          element={
            <ProtectedRoute session={session} loading={loading}>
              <ReportPage />
            </ProtectedRoute>
          }
        />

        {/* ==================================================
            UNKNOWN / INVALID URL
            ================================================== */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
        <Route
        path="/document-checklist"
        element={<DocumentChecklist />}
    />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
