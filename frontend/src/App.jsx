import { Navigate, Route, Routes } from "react-router-dom";
import GuestFormPage from "./pages/GuestFormPage.jsx";
import QueueStatusPage from "./pages/QueueStatusPage.jsx";
import QueueMonitorPage from "./pages/QueueMonitorPage.jsx";
import LoginPage from "./pages/admin/LoginPage.jsx";
import QueueManage from "./pages/admin/QueueManage.jsx";
import BerandaPage from "./pages/admin/BerandaPage.jsx";
import RekapPage from "./pages/admin/RekapPage.jsx";

function ProtectedRoute({ children }) {
  return localStorage.getItem("pst_token")
    ? children
    : <Navigate to="/admin/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<GuestFormPage />} />
      <Route path="/antrean/:kodeUnik" element={<QueueStatusPage />} />
      <Route path="/monitor" element={<QueueMonitorPage />} />
      <Route path="/admin/login" element={<LoginPage />} />
      <Route path="/admin" element={<ProtectedRoute><Navigate to="/admin/dashboard" replace /></ProtectedRoute>} />
      <Route path="/admin/dashboard" element={<ProtectedRoute><BerandaPage /></ProtectedRoute>} />
      <Route path="/admin/antrean" element={<ProtectedRoute><QueueManage /></ProtectedRoute>} />
      <Route path="/admin/rekap" element={<ProtectedRoute><RekapPage /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
