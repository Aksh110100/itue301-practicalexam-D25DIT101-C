import { Suspense, lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import NavBar from "./components/NavBar";
import ProtectedRoute from "./components/ProtectedRoute";
import BookAppointmentPage from "./components/pages/BookAppointmentPage";
import LoginPage from "./components/pages/LoginPage";
import MyAppointmentsPage from "./components/pages/MyAppointmentsPage";
import { AuthProvider } from "./context/AuthContext";

const DoctorPanel = lazy(() => import("./components/pages/DoctorPanel"));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <NavBar />
        <main className="main-content">
          <Suspense fallback={<p className="info-text">Loading...</p>}>
            <Routes>
              <Route path="/" element={<LoginPage />} />
              <Route
                path="/book"
                element={
                  <ProtectedRoute>
                    <BookAppointmentPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-appointments"
                element={
                  <ProtectedRoute>
                    <MyAppointmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/doctor"
                element={
                  <ProtectedRoute allowedRoles={["doctor"]}>
                    <DoctorPanel />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Suspense>
        </main>
      </BrowserRouter>
    </AuthProvider>
  );
}
