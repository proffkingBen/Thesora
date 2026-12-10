import { Routes, Route } from "react-router";
import LandingPage from "../pages/LandingPage.jsx";
import LoginPage from "../pages/auth/LoginPage.jsx";
import RegisterPage from "../pages/auth/RegisterPage.jsx";
import DashboardPage from "../pages/dashboard/DashboardPage.jsx";
import LibraryPage from "../pages/papers/LibraryPage.jsx";
import UploadPage from "../pages/papers/UploadPage.jsx";
import PaperDetailsPage from "../pages/papers/PaperDetailsPage.jsx";
import PdfReaderPage from "../pages/papers/PdfReaderPage.jsx";
import ChatPage from "../pages/chat/ChatPage.jsx";
import SettingsPage from "../pages/settings/SettingsPage.jsx";
import AppLayout from "../components/layout/AppLayout.jsx";
import PlaceholderPage from "../components/common/PlaceholderPage.jsx";
import { ProtectedRoute, GuestRoute } from "./RouteGuards.jsx";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />

      {/* Only for logged-out users */}
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Only for logged-in users */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/papers/:id" element={<PaperDetailsPage />} />
          <Route path="/papers/:id/read" element={<PdfReaderPage />} />
          <Route path="/papers/:id/chat" element={<ChatPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<PlaceholderPage title="Page not found" />} />
    </Routes>
  );
}
