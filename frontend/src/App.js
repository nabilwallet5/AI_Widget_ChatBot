import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ActivationPage from "./pages/ActivationPage";
import SetupWizard from "./pages/SetupWizard";
import ControlCenter from "./pages/ControlCenter";

function ProtectedRoute({ children, requireActivation = false }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="animate-pulse text-[#71717A] font-body text-sm">Loading...</div>
    </div>
  );
  if (user === false || user === null) return <Navigate to="/login" replace />;
  if (requireActivation && !user.activated) return <Navigate to="/activate" replace />;
  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="animate-pulse text-[#71717A] font-body text-sm">Loading...</div>
    </div>
  );

  return (
    <Routes>
      <Route path="/login" element={user && user !== false ? <Navigate to={user.activated ? "/control-center" : "/activate"} replace /> : <LoginPage />} />
      <Route path="/register" element={user && user !== false ? <Navigate to="/activate" replace /> : <RegisterPage />} />
      <Route path="/activate" element={<ProtectedRoute><ActivationPage /></ProtectedRoute>} />
      <Route path="/setup" element={<ProtectedRoute requireActivation><SetupWizard /></ProtectedRoute>} />
      <Route path="/control-center" element={<ProtectedRoute requireActivation><ControlCenter /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
