import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

// ============================================================
// PAGES
// ============================================================

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import RegistrationForm from "./pages/RegistrationForm";
import RegistrationReview from "./pages/RegistrationReview";
import Registrations from "./pages/Registrations";
import Drafts from "./pages/Drafts";
import Reports from "./pages/Reports";
import ReportPage from "./pages/ReportPage";


// ============================================================
// PROTECTED ROUTE
// ============================================================
//
// This component checks whether the user is logged in.
//
// If:
//     localStorage.getItem("isLoggedIn") === "true"
//         → allow access
//
// Otherwise:
//         → redirect to Login
//
// ============================================================

interface ProtectedRouteProps {
  children: React.ReactElement;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const isLoggedIn = localStorage.getItem("isLoggedIn");

  if (isLoggedIn !== "true") {
    return <Navigate to="/" replace />;
  }

  return children;
};

// ============================================================
// APP
// ============================================================

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ====================================================
            LOGIN
            ==================================================== */}

        <Route
          path="/"
          element={<Login />}
        />


        {/* ====================================================
            DASHBOARD
            ==================================================== */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />


        {/* ====================================================
            ALL REGISTRATIONS
            ====================================================
            
            Displays all registration records stored in the
            PostgreSQL database.
            
            URL:
            /registrations
            ==================================================== */}

        <Route
          path="/registrations"
          element={
            <ProtectedRoute>
              <Registrations />
            </ProtectedRoute>
          }
        />


        {/* ====================================================
            CREATE NEW REGISTRATION
            ====================================================
            
            URL:
            /registration/new
            ==================================================== */}

        <Route
          path="/registration/new"
          element={
            <ProtectedRoute>
              <RegistrationForm />
            </ProtectedRoute>
          }
        />
        <Route path="/reports" element={<ReportPage />} />


        {/* ====================================================
            EDIT EXISTING REGISTRATION / DRAFT
            ====================================================
            
            URL example:
            /registration/edit/25
            
            The :id represents the PostgreSQL registration ID.
            
            RegistrationForm should load the existing record
            and allow the user to edit it.
            ==================================================== */}

        <Route
          path="/registration/edit/:id"
          element={
            <ProtectedRoute>
              <RegistrationForm />
            </ProtectedRoute>
          }
        />


        {/* ====================================================
            REGISTRATION REVIEW
            ====================================================
            
            URL example:
            /registration/review/25
            
            Workflow:
            
            Registration Form
                    ↓
              Submit Request
                    ↓
              Save as Draft
                    ↓
              Review Page
                    ↓
             ┌──────┴──────┐
             ↓             ↓
           Edit          Confirm
             ↓             ↓
        Registration    Submit
           Form        Registration
             ↓
          Review
                    ==================================================== */}

        <Route
          path="/registration/review/:id"
          element={
            <ProtectedRoute>
              <RegistrationReview />
            </ProtectedRoute>
          }
        />


        {/* ====================================================
            DRAFT REGISTRATIONS
            ====================================================
            
            URL:
            /drafts
            
            Displays registrations which are still drafts.
            ==================================================== */}

        <Route
          path="/drafts"
          element={
            <ProtectedRoute>
              <Drafts />
            </ProtectedRoute>
          }
        />


        {/* ====================================================
            REPORTS
            ====================================================
            
            URL:
            /reports
            ==================================================== */}

        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <Reports />
            </ProtectedRoute>
          }
        />


        {/* ====================================================
            UNKNOWN / INVALID URL
            ====================================================
            
            Any unknown URL will return to Login.
            
            Example:
            
            /abc
            /test
            /something
                    ↓
                    /
            ==================================================== */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;