import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect, createContext, useContext, useCallback } from "react";
import axios from "axios";
import ActivationPage from "./pages/ActivationPage";
import SetupWizard from "./pages/SetupWizard";
import ControlCenter from "./pages/ControlCenter";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AppContext = createContext(null);
export const useAppState = () => useContext(AppContext);

function AppProvider({ children }) {
  const [activated, setActivated] = useState(null); // null=loading
  const [adminAuth, setAdminAuth] = useState(false);
  const [setupCompleted, setSetupCompleted] = useState(false);

  const checkActivation = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/activation-status`);
      setActivated(data.activated);
      if (data.activated) {
        const { data: setup } = await axios.get(`${API}/setup/load`);
        setSetupCompleted(setup.setup_completed || false);
      }
    } catch {
      setActivated(false);
    }
  }, []);

  useEffect(() => { checkActivation(); }, [checkActivation]);

  return (
    <AppContext.Provider value={{ activated, setActivated, adminAuth, setAdminAuth, setupCompleted, setSetupCompleted }}>
      {children}
    </AppContext.Provider>
  );
}

function AppRoutes() {
  const { activated, setupCompleted, adminAuth } = useAppState();

  if (activated === null) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f5f3ee]">
      <div className="animate-pulse text-zinc-500 font-body text-sm">Loading...</div>
    </div>
  );

  return (
    <Routes>
      <Route path="/activate" element={activated ? <Navigate to="/setup" replace /> : <ActivationPage />} />
      <Route path="/setup" element={!activated ? <Navigate to="/activate" replace /> : <SetupWizard />} />
      <Route path="/control-center" element={!activated ? <Navigate to="/activate" replace /> : <ControlCenter />} />
      <Route path="*" element={<Navigate to={activated ? (setupCompleted ? "/control-center" : "/setup") : "/activate"} replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
